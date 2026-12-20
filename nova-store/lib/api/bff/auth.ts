import "server-only";

import { ApiError } from "@/lib/api/errors";
import type {
    ApiClient,
    ApiRequestOptions,
    ApiResponse,
} from "@/lib/api/client";
import type {
    ApiSchemas,
    ApiSuccessResponseBody,
} from "@/lib/api/types";
import { getNovaApiClient } from "@/lib/api/server/client";
import {
    BACKEND_REFRESH_COOKIE_NAME,
    extractRefreshTokenFromSetCookie,
    readAuthTokens,
    type AuthTokens,
} from "./cookies";
import { SessionExpiredError, UnauthenticatedError } from "./auth-errors";

export { SessionExpiredError, UnauthenticatedError } from "./auth-errors";

export const ACCESS_TOKEN_EXPIRY_SKEW_MS = 30_000;
export const MAX_REFRESH_ATTEMPTS = 1;

// Collapse simultaneous refreshes for the same cookie within this Next.js
// process. Every waiting Route Handler receives the same rotated token pair
// and attaches those tokens to its own response cookies.
const inFlightRefreshes = new Map<string, Promise<AuthTokens>>();

type LoginRequestBody = ApiSchemas["LoginRequest"];
type RegisterRequestBody = ApiSchemas["RegisterRequest"];
type PublicUser = ApiSchemas["PublicUser"];
type LoginResponseBody = ApiSuccessResponseBody<
    "/auth/login",
    "post",
    200
>;
type RefreshResponseBody = ApiSuccessResponseBody<
    "/auth/refresh",
    "post",
    200
>;

export interface AuthDependencies {
    client?: ApiClient;
    now?: () => number;
}

export interface LoginResult {
    user: PublicUser;
    tokens: AuthTokens;
}

export interface AuthenticatedRequestResult<T> {
    data: T;
    status: number;
    headers: Headers;
    /**
     * New tokens when the access token was refreshed. The Route Handler must
     * set these cookies on its response.
     */
    tokens?: AuthTokens;
    refreshed: boolean;
}

function invalidUpstreamResponse(): ApiError {
    return new ApiError({
        status: 502,
        code: "INVALID_UPSTREAM_RESPONSE",
        message: "The service returned an invalid response.",
    });
}

function decodeJwtExpiryMs(token: string): number | null {
    const parts = token.split(".");

    if (parts.length !== 3) {
        return null;
    }

    try {
        const payload: unknown = JSON.parse(
            Buffer.from(parts[1] ?? "", "base64url").toString("utf8"),
        );

        if (
            typeof payload === "object" &&
            payload !== null &&
            "exp" in payload &&
            typeof payload.exp === "number" &&
            Number.isFinite(payload.exp)
        ) {
            return payload.exp * 1000;
        }
    } catch {
        return null;
    }

    return null;
}

/**
 * Checks the access token locally before calling Nova API. A malformed token
 * is treated as invalid so the caller can attempt one refresh.
 */
export function isAccessTokenExpired(
    token: string | undefined,
    now = Date.now(),
    skewMs = ACCESS_TOKEN_EXPIRY_SKEW_MS,
): boolean {
    if (!token) {
        return true;
    }

    const expiresAt = decodeJwtExpiryMs(token);

    if (expiresAt === null) {
        return true;
    }

    return expiresAt <= now + skewMs;
}

function isValidPublicUser(value: unknown): value is PublicUser {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const user = value as Record<string, unknown>;

    return (
        typeof user.id === "string" &&
        typeof user.email === "string" &&
        typeof user.createdAt === "string"
    );
}

function extractAccessToken(body: unknown): string | null {
    if (typeof body !== "object" || body === null || !("data" in body)) {
        return null;
    }

    const data = (body as { data?: unknown }).data;

    if (typeof data !== "object" || data === null || !("accessToken" in data)) {
        return null;
    }

    const accessToken = (data as { accessToken?: unknown }).accessToken;

    return typeof accessToken === "string" && accessToken.length > 0
        ? accessToken
        : null;
}

/**
 * Calls POST /auth/login. Returns the public user and the backend tokens.
 * The caller must keep the tokens on the server and set them as HttpOnly
 * cookies. Never return tokens to the browser.
 */
export async function loginWithBackend(
    credentials: LoginRequestBody,
    deps: AuthDependencies = {},
): Promise<LoginResult> {
    const client = deps.client ?? getNovaApiClient();
    const response = await client.post<LoginResponseBody>( "/auth/login", {
        body: credentials,
        credentials: "omit",
    });

    const body = response.data;
    const user = body?.data?.user;
    const accessToken = body?.data?.accessToken;
    const refreshToken = extractRefreshTokenFromSetCookie(response.headers);

    if (
        !isValidPublicUser(user) ||
        typeof accessToken !== "string" ||
        accessToken.length === 0 ||
        !refreshToken
    ) {
        throw invalidUpstreamResponse();
    }

    return {
        user,
        tokens: { accessToken, refreshToken },
    };
}

/**
 * Calls POST /auth/register. The backend returns the public user only and
 * does not create a session. The caller must log in separately.
 */
export async function registerWithBackend(
    credentials: RegisterRequestBody,
    deps: AuthDependencies = {},
): Promise<PublicUser> {
    const client = deps.client ?? getNovaApiClient();
    const response = await client.post<{
        data?: unknown;
    }>("/auth/register", {
        body: credentials,
        credentials: "omit",
    });

    const user = response.data?.data;

    if (!isValidPublicUser(user)) {
        throw invalidUpstreamResponse();
    }

    return user;
}

/**
 * Calls POST /auth/refresh with the stored refresh token. Nova API rotates
 * the refresh token and returns a new access token plus a Set-Cookie header.
 * Any failure is treated as an expired session so callers clear cookies.
 */
async function requestRefreshWithBackend(
    refreshToken: string,
    deps: AuthDependencies,
): Promise<AuthTokens> {
    if (!refreshToken) {
        throw new SessionExpiredError();
    }

    const client = deps.client ?? getNovaApiClient();
    let response: ApiResponse<RefreshResponseBody>;

    try {
        response = await client.post<RefreshResponseBody>("/auth/refresh", {
            headers: {
                Cookie: `${BACKEND_REFRESH_COOKIE_NAME}=${encodeURIComponent(
                    refreshToken,
                )}`,
            },
            credentials: "omit",
        });
    } catch {
        throw new SessionExpiredError();
    }

    const accessToken = extractAccessToken(response.data);
    const rotatedRefreshToken = extractRefreshTokenFromSetCookie(
        response.headers,
    );

    if (!accessToken || !rotatedRefreshToken) {
        throw new SessionExpiredError();
    }

    return {
        accessToken,
        refreshToken: rotatedRefreshToken,
    };
}

/**
 * Coalesces simultaneous refreshes for the same token in this Next.js
 * process. This covers both explicit refresh Route Handler calls and refreshes
 * triggered by authenticated BFF requests.
 */
export function refreshWithBackend(
    refreshToken: string,
    deps: AuthDependencies = {},
): Promise<AuthTokens> {
    const existing = inFlightRefreshes.get(refreshToken);
    if (existing) return existing;

    const refresh = requestRefreshWithBackend(refreshToken, deps);
    inFlightRefreshes.set(refreshToken, refresh);

    return refresh.finally(() => {
        if (inFlightRefreshes.get(refreshToken) === refresh) {
            inFlightRefreshes.delete(refreshToken);
        }
    });
}

export async function logoutWithBackend(
    refreshToken: string | undefined,
    deps: AuthDependencies = {},
): Promise<boolean> {
    if (!refreshToken) {
        return false;
    }

    const client = deps.client ?? getNovaApiClient();

    try {
        await client.post<undefined>("/auth/logout", {
            headers: {
                Cookie: `${BACKEND_REFRESH_COOKIE_NAME}=${encodeURIComponent(
                    refreshToken,
                )}`,
            },
            credentials: "omit",
        });
        return true;
    } catch {
        return false;
    }
}

/**
 * Calls Nova API with the access token from the request cookie.
 *
 * - Reads the access token from the HttpOnly cookie.
 * - Attaches `Authorization: Bearer <token>`.
 * - Refreshes once when the token is expired, malformed, or rejected with 401.
 * - Retries the original request once after a successful refresh.
 * - Never loops: at most one refresh and one retry.
 * - Throws SessionExpiredError when refresh fails or the retry is rejected.
 *
 * Use only in Route Handlers or Server Actions. It does not set cookies; the
 * caller must attach `result.tokens` to the response. Never call it during
 * Server Component rendering.
 */
export async function requestWithAuth<TResponse, TBody = unknown>(
    request: Request,
    path: string,
    options: Omit<ApiRequestOptions<TBody>, "headers"> & {
        headers?: HeadersInit;
    } = {},
    deps: AuthDependencies = {},
): Promise<AuthenticatedRequestResult<TResponse>> {
    const client = deps.client ?? getNovaApiClient();
    const now = deps.now ?? Date.now;
    const initial = readAuthTokens(request);

    if (!initial.accessToken && !initial.refreshToken) {
        throw new UnauthenticatedError();
    }

    let accessToken = initial.accessToken;
    let refreshToken = initial.refreshToken;
    let tokens: AuthTokens | undefined;
    let refreshAttempts = 0;

    async function refreshOnce(): Promise<void> {
        if (refreshAttempts >= MAX_REFRESH_ATTEMPTS || !refreshToken) {
            throw new SessionExpiredError();
        }

        refreshAttempts += 1;

        try {
            const refreshed = await refreshWithBackend(refreshToken, deps);
            accessToken = refreshed.accessToken;
            refreshToken = refreshed.refreshToken;
            tokens = refreshed;
        } catch {
            throw new SessionExpiredError();
        }
    }

    if (!accessToken || isAccessTokenExpired(accessToken, now())) {
        if (!refreshToken) {
            throw accessToken
                ? new SessionExpiredError()
                : new UnauthenticatedError();
        }

        await refreshOnce();
    }

    async function callBackend(): Promise<ApiResponse<TResponse>> {
        const headers = new Headers(options.headers);
        headers.delete("authorization");
        headers.delete("cookie");
        headers.set("Authorization", `Bearer ${accessToken}`);

        return client.request<TResponse, TBody>(path, {
            ...options,
            headers,
        });
    }

    let response: ApiResponse<TResponse>;

    try {
        response = await callBackend();
    } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) {
            throw error;
        }

        if (refreshAttempts >= MAX_REFRESH_ATTEMPTS || !refreshToken) {
            throw new SessionExpiredError();
        }

        await refreshOnce();

        try {
            response = await callBackend();
        } catch (retryError) {
            if (
                retryError instanceof ApiError &&
                retryError.status === 401
            ) {
                throw new SessionExpiredError();
            }

            throw retryError;
        }
    }

    return {
        data: response.data,
        status: response.status,
        headers: response.headers,
        tokens,
        refreshed: tokens !== undefined,
    };
}
