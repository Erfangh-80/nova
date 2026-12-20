export type ApiFieldErrors = Record<string, string[]>;

export interface ApiErrorResponseMeta {
    status: number;
    headers: Headers;
    url?: string;
}

export interface ApiErrorInit {
    status: number;
    code: string;
    message: string;
    fieldErrors?: ApiFieldErrors;
    formErrors?: string[];
    response?: ApiErrorResponseMeta;
    cause?: unknown;
}

export const SAFE_SERVER_ERROR_MESSAGE =
    "The server could not complete the request. Please try again later.";

export const SAFE_UPSTREAM_ERROR_MESSAGE =
    "The service is temporarily unavailable. Please try again.";

export class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly fieldErrors: ApiFieldErrors;
    readonly formErrors: string[];
    readonly response?: ApiErrorResponseMeta;

    constructor(init: ApiErrorInit) {
        super(
            init.message,
            init.cause === undefined ? undefined : { cause: init.cause },
        );
        this.name = "ApiError";
        this.status = init.status;
        this.code = init.code;
        this.fieldErrors = init.fieldErrors ?? {};
        this.formErrors = init.formErrors ?? [];
        this.response = init.response;
    }

    get isValidationError(): boolean {
        return (
            this.code === "VALIDATION_ERROR" ||
            Object.keys(this.fieldErrors).length > 0 ||
            this.formErrors.length > 0
        );
    }

    get isUnauthorized(): boolean {
        return this.status === 401;
    }

    get isForbidden(): boolean {
        return this.status === 403;
    }

    get isNotFound(): boolean {
        return this.status === 404;
    }

    get isConflict(): boolean {
        return this.status === 409;
    }
}

export interface NormalizeApiErrorInput {
    status: number;
    payload?: unknown;
    headers?: Headers;
    url?: string;
}

type UnknownRecord = Record<string, unknown>;

function toRecord(value: unknown): UnknownRecord | null {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return null;
    }

    return value as UnknownRecord;
}

function toNonEmptyString(value: unknown): string | undefined {
    if (typeof value !== "string") {
        return undefined;
    }

    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function toStringList(value: unknown): string[] {
    if (typeof value === "string") {
        return value.trim() ? [value] : [];
    }

    if (!Array.isArray(value)) {
        return [];
    }

    return value.filter(
        (item): item is string =>
            typeof item === "string" && item.trim().length > 0,
    );
}

interface CollectedValidationErrors {
    fieldErrors: ApiFieldErrors;
    formErrors: string[];
}

function prefixFieldName(prefix: string, field: string): string {
    return prefix ? `${prefix}.${field}` : field;
}

function addFieldErrors(
    source: UnknownRecord,
    prefix: string,
    target: ApiFieldErrors,
): void {
    for (const [field, value] of Object.entries(source)) {
        const messages = toStringList(value);

        if (messages.length === 0) {
            continue;
        }

        const key = prefixFieldName(prefix, field);
        target[key] = [...(target[key] ?? []), ...messages];
    }
}

function collectDetails(
    details: unknown,
    prefix: string,
    collected: CollectedValidationErrors,
): void {
    const record = toRecord(details);

    if (!record) {
        return;
    }

    const hasZodShape =
        Array.isArray(record.formErrors) || toRecord(record.fieldErrors) !== null;

    if (hasZodShape) {
        collected.formErrors.push(...toStringList(record.formErrors));

        const fieldErrors = toRecord(record.fieldErrors);

        if (fieldErrors) {
            addFieldErrors(fieldErrors, prefix, collected.fieldErrors);
        }

        return;
    }

    const sectionKeys = Object.keys(record);
    const hasParamsOrBody =
        (toRecord(record.params) !== null || toRecord(record.body) !== null) &&
        sectionKeys.every((key) => key === "params" || key === "body");

    if (hasParamsOrBody) {
        for (const section of ["params", "body"] as const) {
            if (record[section] !== undefined) {
                const sectionPrefix = prefixFieldName(prefix, section);
                const before = collected.formErrors.length;
                collectDetails(record[section], sectionPrefix, collected);

                for (
                    let index = before;
                    index < collected.formErrors.length;
                    index += 1
                ) {
                    collected.formErrors[index] =
                        `${section}: ${collected.formErrors[index]}`;
                }
            }
        }

        return;
    }

    const entries = Object.entries(record);
    const isFieldErrorsMap =
        entries.length > 0 &&
        entries.every(
            ([, value]) =>
                Array.isArray(value) || typeof value === "string",
        );

    if (isFieldErrorsMap) {
        addFieldErrors(record, prefix, collected.fieldErrors);
    }
}

function fallbackCodeForStatus(status: number, hasFieldErrors: boolean): string {
    if (hasFieldErrors && (status === 400 || status === 422)) {
        return "VALIDATION_ERROR";
    }

    switch (status) {
        case 400:
            return "BAD_REQUEST";
        case 401:
            return "UNAUTHORIZED";
        case 403:
            return "FORBIDDEN";
        case 404:
            return "NOT_FOUND";
        case 409:
            return "CONFLICT";
        case 422:
            return "VALIDATION_ERROR";
        case 429:
            return "RATE_LIMITED";
        default:
            return status >= 500 ? "INTERNAL_SERVER_ERROR" : "HTTP_ERROR";
    }
}

function fallbackMessageForStatus(status: number, hasFieldErrors: boolean): string {
    if (hasFieldErrors) {
        return "Please check the submitted fields and try again.";
    }

    if (status >= 500) {
        return SAFE_SERVER_ERROR_MESSAGE;
    }

    switch (status) {
        case 400:
            return "The request is invalid.";
        case 401:
            return "Authentication is required.";
        case 403:
            return "You do not have permission to perform this action.";
        case 404:
            return "The requested resource was not found.";
        case 409:
            return "The request conflicts with the current state.";
        case 422:
            return "Please check the submitted fields and try again.";
        case 429:
            return "Too many requests. Please try again later.";
        default:
            return "The request failed.";
    }
}

/**
 * Converts the backend's different error envelopes into one stable ApiError.
 *
 * Supported shapes:
 * - { error: { code, message?, details? } }
 * - { error: { code } }
 * - { message, errors } (PATCH /users/me validation)
 * - { message, code } (PATCH /users/me conflicts and missing user)
 * - non-JSON or unknown bodies
 *
 * Server errors (5xx) always get a safe message. Internal backend text is not
 * copied into the normalized error.
 */
export function normalizeApiError(input: NormalizeApiErrorInput): ApiError {
    const { status } = input;
    const headers = input.headers ?? new Headers();
    const response: ApiErrorResponseMeta = {
        status,
        headers,
        ...(input.url ? { url: input.url } : {}),
    };

    const root = toRecord(input.payload);
    const errorObject = toRecord(root?.error);

    const collected: CollectedValidationErrors = {
        fieldErrors: {},
        formErrors: [],
    };

    if (errorObject?.details !== undefined) {
        collectDetails(errorObject.details, "", collected);
    }

    if (root?.errors !== undefined) {
        collectDetails(root.errors, "", collected);
    }

    const hasValidationErrors =
        Object.keys(collected.fieldErrors).length > 0 ||
        collected.formErrors.length > 0;

    const rawCode =
        toNonEmptyString(errorObject?.code) ?? toNonEmptyString(root?.code);

    const code =
        rawCode ?? fallbackCodeForStatus(status, hasValidationErrors);

    const backendMessage =
        status >= 500
            ? undefined
            : (toNonEmptyString(errorObject?.message) ??
              toNonEmptyString(root?.message));

    const message =
        status >= 500
            ? SAFE_SERVER_ERROR_MESSAGE
            : (backendMessage ??
              fallbackMessageForStatus(status, hasValidationErrors));

    return new ApiError({
        status,
        code,
        message,
        fieldErrors: collected.fieldErrors,
        formErrors: collected.formErrors,
        response,
    });
}
