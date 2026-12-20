import { ApiError, normalizeApiError } from "./errors";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryPrimitive = string | number | boolean;

export type QueryValue =
    | QueryPrimitive
    | null
    | undefined
    | readonly QueryPrimitive[];

export type QueryParams = Record<string, QueryValue>;

export interface ApiRequestOptions<TBody = unknown> {
    method?: HttpMethod;
    query?: QueryParams;
    body?: TBody;
    headers?: HeadersInit;
    signal?: AbortSignal;
    credentials?: RequestCredentials;
    cache?: RequestCache;
    /** Next.js server-fetch caching controls; ignored by standard fetch runtimes. */
    next?: { revalidate?: number | false; tags?: string[] };
}

export interface ApiResponse<T> {
    data: T;
    status: number;
    headers: Headers;
}

export interface ApiClientConfig {
    /**
     * Absolute URL for server-side calls, or "" / a same-origin path such as
     * "/api" for browser calls to BFF Route Handlers.
     */
    baseUrl: string;
    fetchImpl?: typeof fetch;
    defaultHeaders?: HeadersInit;
    defaultCredentials?: RequestCredentials;
}

export interface ApiClient {
    request<TResponse, TBody = unknown>(
        path: string,
        options?: ApiRequestOptions<TBody>,
    ): Promise<ApiResponse<TResponse>>;
    get<TResponse>(
        path: string,
        options?: Omit<ApiRequestOptions<never>, "method" | "body">,
    ): Promise<ApiResponse<TResponse>>;
    post<TResponse, TBody = unknown>(
        path: string,
        options?: Omit<ApiRequestOptions<TBody>, "method">,
    ): Promise<ApiResponse<TResponse>>;
    put<TResponse, TBody = unknown>(
        path: string,
        options?: Omit<ApiRequestOptions<TBody>, "method">,
    ): Promise<ApiResponse<TResponse>>;
    patch<TResponse, TBody = unknown>(
        path: string,
        options?: Omit<ApiRequestOptions<TBody>, "method">,
    ): Promise<ApiResponse<TResponse>>;
    delete<TResponse>(
        path: string,
        options?: Omit<ApiRequestOptions<never>, "method" | "body">,
    ): Promise<ApiResponse<TResponse>>;
}

function serializeQuery(query: QueryParams | undefined): string {
    if (!query) {
        return "";
    }

    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null) {
            continue;
        }

        if (Array.isArray(value)) {
            for (const item of value) {
                params.append(key, String(item));
            }
        } else {
            params.append(key, String(value));
        }
    }

    return params.toString();
}

function buildUrl(
    baseUrl: string,
    path: string,
    query: QueryParams | undefined,
): string {
    const normalizedBase = baseUrl.replace(/\/+$/, "");
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const queryString = serializeQuery(query);

    if (!queryString) {
        return `${normalizedBase}${normalizedPath}`;
    }

    const separator = normalizedPath.includes("?") ? "&" : "?";
    return `${normalizedBase}${normalizedPath}${separator}${queryString}`;
}

function isRawBody(body: unknown): body is BodyInit {
    if (typeof FormData !== "undefined" && body instanceof FormData) {
        return true;
    }

    if (
        typeof URLSearchParams !== "undefined" &&
        body instanceof URLSearchParams
    ) {
        return true;
    }

    if (typeof Blob !== "undefined" && body instanceof Blob) {
        return true;
    }

    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
        return true;
    }

    return typeof body === "string";
}

function prepareBody(
    body: unknown,
    headers: Headers,
): BodyInit | undefined {
    if (body === undefined) {
        return undefined;
    }

    if (typeof FormData !== "undefined" && body instanceof FormData) {
        // Let fetch set the multipart boundary. A manually set Content-Type
        // would be wrong because it lacks the boundary parameter.
        headers.delete("content-type");
        return body;
    }

    if (isRawBody(body)) {
        return body;
    }

    if (!headers.has("content-type")) {
        headers.set("Content-Type", "application/json");
    }

    return JSON.stringify(body);
}

function isAbortError(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "name" in error &&
        error.name === "AbortError"
    );
}

function isJsonContentType(contentType: string): boolean {
    const normalized = contentType.toLowerCase();
    return (
        normalized.includes("application/json") ||
        normalized.includes("+json")
    );
}

async function parseResponse<T>(response: Response): Promise<T> {
    const text = await response.text();
    const contentType = response.headers.get("content-type") ?? "";
    const responseMeta = {
        status: response.status,
        headers: response.headers,
        ...(response.url ? { url: response.url } : {}),
    };

    if (!response.ok) {
        let payload: unknown;

        if (text.trim() && isJsonContentType(contentType)) {
            try {
                payload = JSON.parse(text) as unknown;
            } catch {
                payload = undefined;
            }
        }

        throw normalizeApiError({
            status: response.status,
            payload,
            headers: response.headers,
            url: response.url || undefined,
        });
    }

    if (
        response.status === 204 ||
        response.status === 205 ||
        text.length === 0
    ) {
        return undefined as T;
    }

    if (isJsonContentType(contentType)) {
        try {
            return JSON.parse(text) as T;
        } catch (error) {
            throw new ApiError({
                status: response.status,
                code: "INVALID_RESPONSE",
                message: "The server returned an invalid response.",
                response: responseMeta,
                cause: error,
            });
        }
    }

    // Non-JSON successful responses are returned as text.
    return text as T;
}

export function createApiClient(config: ApiClientConfig): ApiClient {
    const baseUrl = config.baseUrl.replace(/\/+$/, "");
    const defaultCredentials = config.defaultCredentials ?? "same-origin";
    const fetchImpl: typeof fetch =
        config.fetchImpl ?? ((input, init) => fetch(input, init));

    async function request<TResponse, TBody = unknown>(
        path: string,
        options: ApiRequestOptions<TBody> = {},
    ): Promise<ApiResponse<TResponse>> {
        const method = options.method ?? "GET";
        const headers = new Headers(config.defaultHeaders);

        if (options.headers) {
            new Headers(options.headers).forEach((value, key) => {
                headers.set(key, value);
            });
        }

        if (!headers.has("accept")) {
            headers.set("Accept", "application/json");
        }

        const body = prepareBody(options.body, headers);
        const url = buildUrl(baseUrl, path, options.query);
        const init: RequestInit = {
            method,
            headers,
            body,
            signal: options.signal,
            credentials: options.credentials ?? defaultCredentials,
        };

        if (options.cache !== undefined) {
            init.cache = options.cache;
        }
        if (options.next !== undefined) {
            Object.assign(init, { next: options.next });
        }

        try {
            const response = await fetchImpl(url, init);
            const data = await parseResponse<TResponse>(response);

            return {
                data,
                status: response.status,
                headers: response.headers,
            };
        } catch (error) {
            if (error instanceof ApiError || isAbortError(error)) {
                throw error;
            }

            throw new ApiError({
                status: 0,
                code: "NETWORK_ERROR",
                message:
                    "Cannot reach the server. Check your connection and try again.",
                cause: error,
            });
        }
    }

    return {
        request,
        get<TResponse>(
            path: string,
            options: Omit<ApiRequestOptions<never>, "method" | "body"> = {},
        ) {
            return request<TResponse>(path, { ...options, method: "GET" });
        },
        post<TResponse, TBody = unknown>(
            path: string,
            options: Omit<ApiRequestOptions<TBody>, "method"> = {},
        ) {
            return request<TResponse, TBody>(path, {
                ...options,
                method: "POST",
            });
        },
        put<TResponse, TBody = unknown>(
            path: string,
            options: Omit<ApiRequestOptions<TBody>, "method"> = {},
        ) {
            return request<TResponse, TBody>(path, {
                ...options,
                method: "PUT",
            });
        },
        patch<TResponse, TBody = unknown>(
            path: string,
            options: Omit<ApiRequestOptions<TBody>, "method"> = {},
        ) {
            return request<TResponse, TBody>(path, {
                ...options,
                method: "PATCH",
            });
        },
        delete<TResponse>(
            path: string,
            options: Omit<ApiRequestOptions<never>, "method" | "body"> = {},
        ) {
            return request<TResponse>(path, { ...options, method: "DELETE" });
        },
    };
}
