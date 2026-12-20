import "server-only";

export const ACCESS_TOKEN_COOKIE_NAME = "nova_access_token";
export const REFRESH_TOKEN_COOKIE_NAME = "nova_refresh_token";
export const BACKEND_REFRESH_COOKIE_NAME = "refreshToken";

/**
 * Nova API access tokens are HS256 JWTs with a 15-minute lifetime.
 */
export const ACCESS_TOKEN_MAX_AGE_SECONDS = 15 * 60;

/**
 * Nova API refresh tokens are stored for 7 days and rotated on refresh.
 */
export const REFRESH_TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface AuthCookieSettings {
    httpOnly: true;
    secure: boolean;
    sameSite: "lax";
    path: "/";
}

export function getAuthCookieSettings(
    isProduction: boolean,
): AuthCookieSettings {
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
    };
}

function serializeCookie(
    name: string,
    value: string,
    maxAge: number,
    isProduction: boolean,
): string {
    const settings = getAuthCookieSettings(isProduction);
    const parts = [
        `${name}=${encodeURIComponent(value)}`,
        `Path=${settings.path}`,
        `Max-Age=${maxAge}`,
        "HttpOnly",
        "SameSite=Lax",
    ];

    if (settings.secure) {
        parts.push("Secure");
    }

    return parts.join("; ");
}

function serializeClearCookie(name: string, isProduction: boolean): string {
    const settings = getAuthCookieSettings(isProduction);
    const parts = [
        `${name}=`,
        `Path=${settings.path}`,
        "Max-Age=0",
        "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
        "HttpOnly",
        "SameSite=Lax",
    ];

    if (settings.secure) {
        parts.push("Secure");
    }

    return parts.join("; ");
}

export function serializeAccessTokenCookie(
    token: string,
    isProduction: boolean,
): string {
    if (!token) {
        throw new TypeError("Access token must be a non-empty string.");
    }

    return serializeCookie(
        ACCESS_TOKEN_COOKIE_NAME,
        token,
        ACCESS_TOKEN_MAX_AGE_SECONDS,
        isProduction,
    );
}

export function serializeRefreshTokenCookie(
    token: string,
    isProduction: boolean,
): string {
    if (!token) {
        throw new TypeError("Refresh token must be a non-empty string.");
    }

    return serializeCookie(
        REFRESH_TOKEN_COOKIE_NAME,
        token,
        REFRESH_TOKEN_MAX_AGE_SECONDS,
        isProduction,
    );
}

export function serializeClearAccessTokenCookie(
    isProduction: boolean,
): string {
    return serializeClearCookie(ACCESS_TOKEN_COOKIE_NAME, isProduction);
}

export function serializeClearRefreshTokenCookie(
    isProduction: boolean,
): string {
    return serializeClearCookie(REFRESH_TOKEN_COOKIE_NAME, isProduction);
}

export function setAuthCookies(
    response: Response,
    tokens: AuthTokens,
    isProduction: boolean,
): Response {
    response.headers.append(
        "Set-Cookie",
        serializeAccessTokenCookie(tokens.accessToken, isProduction),
    );
    response.headers.append(
        "Set-Cookie",
        serializeRefreshTokenCookie(tokens.refreshToken, isProduction),
    );

    return response;
}

export function clearAuthCookies(
    response: Response,
    isProduction: boolean,
): Response {
    response.headers.append(
        "Set-Cookie",
        serializeClearAccessTokenCookie(isProduction),
    );
    response.headers.append(
        "Set-Cookie",
        serializeClearRefreshTokenCookie(isProduction),
    );

    return response;
}

export function readCookieValue(
    cookieHeader: string | null | undefined,
    name: string,
): string | undefined {
    if (!cookieHeader) {
        return undefined;
    }

    for (const part of cookieHeader.split(";")) {
        const separator = part.indexOf("=");

        if (separator === -1) {
            continue;
        }

        const cookieName = part.slice(0, separator).trim();

        if (cookieName !== name) {
            continue;
        }

        const rawValue = part.slice(separator + 1).trim();

        if (!rawValue) {
            return undefined;
        }

        try {
            return decodeURIComponent(rawValue);
        } catch {
            return rawValue;
        }
    }

    return undefined;
}

export function readAuthTokens(request: Request): {
    accessToken?: string;
    refreshToken?: string;
} {
    const cookieHeader = request.headers.get("cookie");

    return {
        accessToken: readCookieValue(
            cookieHeader,
            ACCESS_TOKEN_COOKIE_NAME,
        ),
        refreshToken: readCookieValue(
            cookieHeader,
            REFRESH_TOKEN_COOKIE_NAME,
        ),
    };
}

/**
 * Extracts the rotated refresh token from backend Set-Cookie headers without
 * forwarding the backend cookie to the browser.
 */
export function extractRefreshTokenFromSetCookie(
    headers: Headers,
): string | null {
    const cookies =
        typeof headers.getSetCookie === "function"
            ? headers.getSetCookie()
            : headers.get("set-cookie")
              ? [headers.get("set-cookie") as string]
              : [];

    for (const cookie of cookies) {
        const firstPart = cookie.split(";", 1)[0] ?? "";
        const separator = firstPart.indexOf("=");

        if (separator === -1) {
            continue;
        }

        const name = firstPart.slice(0, separator).trim();

        if (name !== BACKEND_REFRESH_COOKIE_NAME) {
            continue;
        }

        const rawValue = firstPart.slice(separator + 1).trim();

        if (!rawValue) {
            return null;
        }

        try {
            return decodeURIComponent(rawValue);
        } catch {
            return rawValue;
        }
    }

    return null;
}
