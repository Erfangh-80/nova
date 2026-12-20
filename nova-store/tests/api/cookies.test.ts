import { describe, expect, it } from "vitest";

import {
    ACCESS_TOKEN_COOKIE_NAME,
    ACCESS_TOKEN_MAX_AGE_SECONDS,
    REFRESH_TOKEN_COOKIE_NAME,
    REFRESH_TOKEN_MAX_AGE_SECONDS,
    clearAuthCookies,
    extractRefreshTokenFromSetCookie,
    getAuthCookieSettings,
    readAuthTokens,
    readCookieValue,
    serializeAccessTokenCookie,
    serializeClearAccessTokenCookie,
    serializeClearRefreshTokenCookie,
    serializeRefreshTokenCookie,
    setAuthCookies,
} from "@/lib/api/bff/cookies";

describe("BFF authentication cookies", () => {
    it("uses two separate HttpOnly cookies with the backend lifetimes", () => {
        expect(ACCESS_TOKEN_COOKIE_NAME).toBe("nova_access_token");
        expect(REFRESH_TOKEN_COOKIE_NAME).toBe("nova_refresh_token");
        expect(ACCESS_TOKEN_MAX_AGE_SECONDS).toBe(900);
        expect(REFRESH_TOKEN_MAX_AGE_SECONDS).toBe(604_800);
    });

    it("uses Lax, Path=/, HttpOnly, and Secure only in production", () => {
        expect(getAuthCookieSettings(false)).toEqual({
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path: "/",
        });
        expect(getAuthCookieSettings(true)).toEqual({
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            path: "/",
        });
    });

    it("serializes the access and refresh cookies with correct attributes", () => {
        const access = serializeAccessTokenCookie("access-token", false);
        const refresh = serializeRefreshTokenCookie("refresh-token", false);
        const productionAccess = serializeAccessTokenCookie(
            "access-token",
            true,
        );

        expect(access).toBe(
            "nova_access_token=access-token; Path=/; Max-Age=900; HttpOnly; SameSite=Lax",
        );
        expect(refresh).toBe(
            "nova_refresh_token=refresh-token; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax",
        );
        expect(access).not.toContain("Secure");
        expect(access).not.toContain("Domain=");
        expect(productionAccess).toContain("; Secure");
        expect(productionAccess).not.toContain("Domain=");
    });

    it("rejects empty token values", () => {
        expect(() => serializeAccessTokenCookie("", false)).toThrow(TypeError);
        expect(() => serializeRefreshTokenCookie("", false)).toThrow(TypeError);
    });

    it("serializes clearing cookies for both tokens", () => {
        const access = serializeClearAccessTokenCookie(true);
        const refresh = serializeClearRefreshTokenCookie(true);

        for (const cookie of [access, refresh]) {
            expect(cookie).toContain("Max-Age=0");
            expect(cookie).toContain(
                "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
            );
            expect(cookie).toContain("Path=/");
            expect(cookie).toContain("HttpOnly");
            expect(cookie).toContain("SameSite=Lax");
            expect(cookie).toContain("Secure");
        }

        expect(access).toContain("nova_access_token=;");
        expect(refresh).toContain("nova_refresh_token=;");
    });

    it("sets and clears both cookies on a response", () => {
        const set = setAuthCookies(
            new Response(null),
            { accessToken: "a", refreshToken: "r" },
            false,
        );
        const cleared = clearAuthCookies(new Response(null), true);
        const setCookies = set.headers.getSetCookie();
        const clearedCookies = cleared.headers.getSetCookie();

        expect(setCookies).toHaveLength(2);
        expect(setCookies[0]).toContain("nova_access_token=a;");
        expect(setCookies[1]).toContain("nova_refresh_token=r;");
        expect(clearedCookies).toHaveLength(2);
        expect(clearedCookies[0]).toContain("nova_access_token=;");
        expect(clearedCookies[1]).toContain("nova_refresh_token=;");
        expect(clearedCookies[0]).toContain("Max-Age=0");
        expect(clearedCookies[1]).toContain("Max-Age=0");
    });

    it("reads both auth cookies from a request", () => {
        const request = new Request("http://app.test/api/auth/me", {
            headers: {
                cookie: "theme=dark; nova_access_token=access-1; nova_refresh_token=refresh-1",
            },
        });

        expect(readAuthTokens(request)).toEqual({
            accessToken: "access-1",
            refreshToken: "refresh-1",
        });
        expect(readCookieValue(undefined, "nova_access_token")).toBeUndefined();
        expect(readCookieValue("nova_access_token=", "nova_access_token")).toBeUndefined();
    });

    it("extracts only the backend refresh token from Set-Cookie headers", () => {
        const headers = new Headers();
        headers.append(
            "set-cookie",
            "refreshToken=rotated-token; Max-Age=604800; Path=/auth; HttpOnly; SameSite=Lax",
        );
        headers.append("set-cookie", "other=value; Path=/");

        expect(extractRefreshTokenFromSetCookie(headers)).toBe("rotated-token");

        const clearedHeaders = new Headers();
        clearedHeaders.append(
            "set-cookie",
            "refreshToken=; Path=/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT",
        );

        expect(extractRefreshTokenFromSetCookie(clearedHeaders)).toBeNull();
        expect(extractRefreshTokenFromSetCookie(new Headers())).toBeNull();
    });
});
