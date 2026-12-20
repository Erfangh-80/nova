import "server-only";

import { ApiError, SAFE_UPSTREAM_ERROR_MESSAGE } from "@/lib/api/errors";
import {
    BffAuthError,
    SessionExpiredError,
    UnauthenticatedError,
} from "./auth-errors";
import { BffOriginError } from "./origin";

interface BffErrorBody {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
    formErrors?: string[];
}

export function bffJson<T>(data: T, init: ResponseInit = {}): Response {
    const headers = new Headers(init.headers);
    headers.set("Content-Type", "application/json; charset=utf-8");

    if (!headers.has("Cache-Control")) {
        headers.set("Cache-Control", "no-store");
    }

    return new Response(JSON.stringify(data), {
        ...init,
        headers,
    });
}

function errorResponse(status: number, body: BffErrorBody): Response {
    return bffJson({ error: body }, { status });
}

/**
 * Converts errors into a safe, consistent BFF error response.
 * - 4xx ApiError responses keep their code, safe message, and field errors.
 * - 5xx, network, and upstream failures become 502 with a safe message.
 * - Unknown errors become 500 without exposing internal details.
 */
export function toBffErrorResponse(error: unknown): Response {
    if (error instanceof UnauthenticatedError) {
        return errorResponse(401, {
            code: error.code,
            message: error.message,
        });
    }

    if (error instanceof SessionExpiredError) {
        return errorResponse(401, {
            code: error.code,
            message: error.message,
        });
    }

    if (error instanceof BffAuthError) {
        return errorResponse(error.status, {
            code: error.code,
            message: error.message,
        });
    }

    if (error instanceof BffOriginError) {
        return errorResponse(403, {
            code: "INVALID_ORIGIN",
            message: error.message,
        });
    }

    if (error instanceof ApiError) {
        if (error.status >= 400 && error.status < 500) {
            const body: BffErrorBody = {
                code: error.code,
                message: error.message,
            };

            if (Object.keys(error.fieldErrors).length > 0) {
                body.fieldErrors = error.fieldErrors;
            }

            if (error.formErrors.length > 0) {
                body.formErrors = error.formErrors;
            }

            return errorResponse(error.status, body);
        }

        return errorResponse(502, {
            code: "UPSTREAM_ERROR",
            message: SAFE_UPSTREAM_ERROR_MESSAGE,
        });
    }

    return errorResponse(500, {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
    });
}
