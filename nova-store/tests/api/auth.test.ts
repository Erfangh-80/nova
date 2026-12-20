import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { POST as refreshRoute } from "@/app/api/auth/refresh/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { GET as meRoute } from "@/app/api/auth/me/route";
import { requestWithAuth } from "@/lib/api/bff/auth";
import { createApiClient } from "@/lib/api/client";

type FetchLike = (
    input: RequestInfo | URL,
    init?: RequestInit,
) => Promise<Response>;

const USER = {
    id: "8f14e45f-ceea-4e7a-9b0b-2c1f0e6c9a11",
    email: "user@example.com",
    createdAt: "2026-12-16T10:00:00.000Z",
};

function makeJwt(expSeconds: number): string {
    const encode = (value: unknown) =>
        Buffer.from(JSON.stringify(value), "utf8").toString("base64url");

    return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
        sub: USER.id,
        email: USER.email,
        exp: expSeconds,
    })}.signature`;
}

function validAccessToken(nonce = "access-token-1") {
    if (nonce === "access-token-1") {
        return makeJwt(Math.floor(Date.now() / 1000) + 900);
    }

    return nonce;
}

function expiredAccessToken() {
    return makeJwt(Math.floor(Date.now() / 1000) - 60);
}

function mockBackend(
    handler: (url: string, init: RequestInit) => Response | Promise<Response>,
) {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
        handler(String(input), init ?? {}),
    );
    vi.stubGlobal("fetch", fetchImpl);
    return fetchImpl;
}

function backendJson(
    body: unknown,
    init: { status?: number; setCookie?: string } = {},
): Response {
    const headers = new Headers({ "content-type": "application/json" });

    if (init.setCookie) {
        headers.append("set-cookie", init.setCookie);
    }

    return new Response(JSON.stringify(body), {
        status: init.status ?? 200,
        headers,
    });
}

function loginBackendResponse(
    accessToken: string,
    refreshToken: string,
): Response {
    return backendJson(
        { data: { user: USER, accessToken } },
        {
            status: 200,
            setCookie: `refreshToken=${refreshToken}; Max-Age=604800; Path=/auth; HttpOnly; SameSite=Lax`,
        },
    );
}

function refreshBackendResponse(
    accessToken: string,
    refreshToken: string,
): Response {
    return backendJson(
        { data: { accessToken } },
        {
            status: 200,
            setCookie: `refreshToken=${refreshToken}; Max-Age=604800; Path=/auth; HttpOnly; SameSite=Lax`,
        },
    );
}

function makeRequest(
    path: string,
    options: {
        method?: string;
        body?: unknown;
        cookie?: string;
        origin?: string | null;
        fetchSite?: string | null;
    } = {},
): Request {
    const headers = new Headers();

    if (options.origin !== null) {
        headers.set("Origin", options.origin ?? "https://app.test");
    }

    if (options.fetchSite !== null) {
        headers.set("Sec-Fetch-Site", options.fetchSite ?? "same-origin");
    }

    if (options.body !== undefined) {
        headers.set("Content-Type", "application/json");
    }

    if (options.cookie) {
        headers.set("Cookie", options.cookie);
    }

    return new Request(`https://app.test${path}`, {
        method: options.method ?? "POST",
        headers,
        body:
            options.body === undefined
                ? undefined
                : JSON.stringify(options.body),
    });
}

function foundCookie(response: Response, name: string): string | undefined {
    return response.headers
        .getSetCookie()
        .find((cookie) => cookie.startsWith(`${name}=`));
}

function cookieValue(response: Response, name: string): string | undefined {
    const cookie = foundCookie(response, name);

    if (!cookie) {
        return undefined;
    }

    const firstPart = cookie.split(";", 1)[0] ?? "";
    const separator = firstPart.indexOf("=");

    return separator === -1
        ? undefined
        : decodeURIComponent(firstPart.slice(separator + 1));
}

function header(init: RequestInit, name: string): string | null {
    return new Headers(init.headers).get(name);
}

describe("Authentication Route Handlers", () => {
    beforeEach(() => {
        process.env.NOVA_API_URL = "http://api.test";
        process.env.NOVA_APP_ORIGIN = "https://app.test";
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        delete process.env.NOVA_API_URL;
        delete process.env.NOVA_APP_ORIGIN;
    });

    it("logs in, sets both HttpOnly cookies, and returns no tokens", async () => {
        const fetchImpl = mockBackend(async (url, init) => {
            expect(url).toBe("http://api.test/auth/login");
            expect(init.method).toBe("POST");
            expect(JSON.parse(String(init.body))).toEqual({
                email: USER.email,
                password: "SecurePass123!",
            });
            return loginBackendResponse("access-token-1", "refresh-token-1");
        });

        const response = await loginRoute(
            makeRequest("/api/auth/login", {
                body: { email: USER.email, password: "SecurePass123!" },
            }),
            undefined,
        );
        const text = await response.text();

        expect(response.status).toBe(200);
        expect(fetchImpl).toHaveBeenCalledTimes(1);
        expect(JSON.parse(text)).toEqual({ data: { user: USER } });
        expect(text).not.toContain("access-token-1");
        expect(text).not.toContain("refresh-token-1");
        expect(text).not.toContain("accessToken");
        expect(text).not.toContain("refreshToken");
        expect(cookieValue(response, "nova_access_token")).toBe(
            "access-token-1",
        );
        expect(cookieValue(response, "nova_refresh_token")).toBe(
            "refresh-token-1",
        );
        expect(foundCookie(response, "nova_access_token")).toContain(
            "HttpOnly",
        );
        expect(foundCookie(response, "nova_access_token")).toContain(
            "SameSite=Lax",
        );
        expect(foundCookie(response, "nova_access_token")).toContain(
            "Path=/",
        );
        expect(foundCookie(response, "nova_access_token")).toContain(
            "Max-Age=900",
        );
        expect(foundCookie(response, "nova_refresh_token")).toContain(
            "Max-Age=604800",
        );
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(response.headers.get("set-cookie")).not.toContain("Path=/auth");
    });

    it("returns normalized errors and no cookies for failed login", async () => {
        mockBackend(() =>
            backendJson(
                {
                    error: {
                        code: "INVALID_CREDENTIALS",
                        message: "Invalid email or password",
                    },
                },
                { status: 401 },
            ),
        );

        const response = await loginRoute(
            makeRequest("/api/auth/login", {
                body: { email: USER.email, password: "wrong" },
            }),
            undefined,
        );

        expect(response.status).toBe(401);
        expect(response.headers.getSetCookie()).toHaveLength(0);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "INVALID_CREDENTIALS",
                message: "Invalid email or password",
            },
        });
    });

    it("returns field validation errors for login", async () => {
        mockBackend(() =>
            backendJson(
                {
                    error: {
                        code: "VALIDATION_ERROR",
                        message: "Invalid input",
                        details: {
                            formErrors: [],
                            fieldErrors: {
                                email: ["Invalid email address"],
                                password: ["Too small: expected string to have >=1 characters"],
                            },
                        },
                    },
                },
                { status: 400 },
            ),
        );

        const response = await loginRoute(
            makeRequest("/api/auth/login", {
                body: { email: "bad", password: "" },
            }),
            undefined,
        );

        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid input",
                fieldErrors: {
                    email: ["Invalid email address"],
                    password: [
                        "Too small: expected string to have >=1 characters",
                    ],
                },
            },
        });
    });

    it("rejects login without a trusted Origin and does not call the backend", async () => {
        const fetchImpl = mockBackend(() =>
            loginBackendResponse("access-token-1", "refresh-token-1"),
        );

        const response = await loginRoute(
            makeRequest("/api/auth/login", {
                body: { email: USER.email, password: "SecurePass123!" },
                origin: null,
            }),
            undefined,
        );

        expect(response.status).toBe(403);
        expect(fetchImpl).not.toHaveBeenCalled();
        expect(response.headers.getSetCookie()).toHaveLength(0);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "INVALID_ORIGIN",
                message: "The request origin is not allowed.",
            },
        });
    });

    it("registers, then logs in because the backend creates no session", async () => {
        const calls: string[] = [];
        mockBackend(async (url) => {
            calls.push(url);

            if (url === "http://api.test/auth/register") {
                return backendJson({ data: USER }, { status: 201 });
            }

            if (url === "http://api.test/auth/login") {
                return loginBackendResponse(
                    "access-token-1",
                    "refresh-token-1",
                );
            }

            throw new Error(`unexpected URL: ${url}`);
        });

        const response = await registerRoute(
            makeRequest("/api/auth/register", {
                body: { email: USER.email, password: "SecurePass123!" },
            }),
            undefined,
        );
        const text = await response.text();

        expect(calls).toEqual([
            "http://api.test/auth/register",
            "http://api.test/auth/login",
        ]);
        expect(response.status).toBe(201);
        expect(JSON.parse(text)).toEqual({ data: USER });
        expect(text).not.toContain("accessToken");
        expect(text).not.toContain("refreshToken");
        expect(cookieValue(response, "nova_access_token")).toBe(
            "access-token-1",
        );
        expect(cookieValue(response, "nova_refresh_token")).toBe(
            "refresh-token-1",
        );
    });

    it("handles duplicate registration without setting cookies", async () => {
        mockBackend(() =>
            backendJson(
                {
                    error: {
                        code: "EMAIL_ALREADY_EXISTS",
                        message: "Email already exists",
                    },
                },
                { status: 409 },
            ),
        );

        const response = await registerRoute(
            makeRequest("/api/auth/register", {
                body: { email: USER.email, password: "SecurePass123!" },
            }),
            undefined,
        );

        expect(response.status).toBe(409);
        expect(response.headers.getSetCookie()).toHaveLength(0);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "EMAIL_ALREADY_EXISTS",
                message: "Email already exists",
            },
        });
    });

    it("rotates both cookies on refresh", async () => {
        mockBackend(async (url, init) => {
            expect(url).toBe("http://api.test/auth/refresh");
            expect(init.method).toBe("POST");
            expect(header(init, "cookie")).toContain(
                "refreshToken=old-refresh-token",
            );
            return refreshBackendResponse(
                "new-access-token",
                "new-refresh-token",
            );
        });

        const response = await refreshRoute(
            makeRequest("/api/auth/refresh", {
                cookie: "nova_access_token=old-access-token; nova_refresh_token=old-refresh-token",
            }),
            undefined,
        );

        expect(response.status).toBe(204);
        expect(await response.text()).toBe("");
        expect(cookieValue(response, "nova_access_token")).toBe(
            "new-access-token",
        );
        expect(cookieValue(response, "nova_refresh_token")).toBe(
            "new-refresh-token",
        );
        expect(cookieValue(response, "nova_access_token")).not.toBe(
            "old-access-token",
        );
        expect(cookieValue(response, "nova_refresh_token")).not.toBe(
            "old-refresh-token",
        );
        expect(foundCookie(response, "nova_access_token")).toContain(
            "Max-Age=900",
        );
        expect(foundCookie(response, "nova_refresh_token")).toContain(
            "Max-Age=604800",
        );
    });

    it("clears both cookies when refresh fails", async () => {
        mockBackend(() =>
            backendJson(
                {
                    error: {
                        code: "INVALID_CREDENTIALS",
                        message: "Invalid email or password",
                    },
                },
                { status: 401 },
            ),
        );

        const response = await refreshRoute(
            makeRequest("/api/auth/refresh", {
                cookie: "nova_access_token=old-access-token; nova_refresh_token=old-refresh-token",
            }),
            undefined,
        );

        expect(response.status).toBe(401);
        expect(foundCookie(response, "nova_access_token")).toContain("Max-Age=0");
        expect(foundCookie(response, "nova_refresh_token")).toContain("Max-Age=0");
        expect(cookieValue(response, "nova_refresh_token")).toBe("");
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "SESSION_EXPIRED",
                message: "Your session has ended. Please sign in again.",
            },
        });
    });

    it("clears both cookies when refresh has no refresh cookie", async () => {
        const fetchImpl = mockBackend(() =>
            refreshBackendResponse("new-access", "new-refresh"),
        );

        const response = await refreshRoute(
            makeRequest("/api/auth/refresh", {
                cookie: "nova_access_token=old-access-token",
            }),
            undefined,
        );

        expect(response.status).toBe(401);
        expect(fetchImpl).not.toHaveBeenCalled();
        expect(foundCookie(response, "nova_access_token")).toContain("Max-Age=0");
        expect(foundCookie(response, "nova_refresh_token")).toContain("Max-Age=0");
    });

    it("logs out and clears cookies even when the backend is unavailable", async () => {
        const fetchImpl = mockBackend(() => {
            throw new TypeError("fetch failed");
        });

        const response = await logoutRoute(
            makeRequest("/api/auth/logout", {
                cookie: "nova_access_token=access-token-1; nova_refresh_token=refresh-token-1",
            }),
            undefined,
        );

        expect(fetchImpl).toHaveBeenCalledTimes(1);
        expect(response.status).toBe(204);
        expect(await response.text()).toBe("");
        expect(foundCookie(response, "nova_access_token")).toContain("Max-Age=0");
        expect(foundCookie(response, "nova_refresh_token")).toContain("Max-Age=0");
    });

    it("logs out with no cookie and still returns 204 with clearing cookies", async () => {
        const fetchImpl = mockBackend(() => new Response(null, { status: 204 }));

        const response = await logoutRoute(
            makeRequest("/api/auth/logout"),
            undefined,
        );

        expect(fetchImpl).not.toHaveBeenCalled();
        expect(response.status).toBe(204);
        expect(foundCookie(response, "nova_access_token")).toContain("Max-Age=0");
        expect(foundCookie(response, "nova_refresh_token")).toContain("Max-Age=0");
    });

    it("returns the current user without tokens and attaches the access token", async () => {
        const accessToken = validAccessToken();
        mockBackend(async (url, init) => {
            expect(url).toBe("http://api.test/users/me");
            expect(header(init, "authorization")).toBe(
                `Bearer ${accessToken}`,
            );
            return backendJson({ data: USER });
        });

        const response = await meRoute(
            makeRequest("/api/auth/me", {
                method: "GET",
                cookie: `nova_access_token=${accessToken}; nova_refresh_token=refresh-token-1`,
            }),
            undefined,
        );
        const text = await response.text();

        expect(response.status).toBe(200);
        expect(JSON.parse(text)).toEqual({ data: USER });
        expect(text).not.toContain(accessToken);
        expect(text).not.toContain("accessToken");
        expect(text).not.toContain("refreshToken");
        expect(response.headers.getSetCookie()).toHaveLength(0);
    });

    it("refreshes an expired access token once and retries the request", async () => {
        const expired = expiredAccessToken();
        let meCalls = 0;
        let refreshCalls = 0;
        mockBackend(async (url, init) => {
            if (url === "http://api.test/auth/refresh") {
                refreshCalls += 1;
                expect(header(init, "cookie")).toContain(
                    "refreshToken=refresh-token-1",
                );
                return refreshBackendResponse(
                    "access-token-2",
                    "refresh-token-2",
                );
            }

            if (url === "http://api.test/users/me") {
                meCalls += 1;
                expect(header(init, "authorization")).toBe(
                    `Bearer ${meCalls === 1 ? "access-token-2" : "unexpected"}`,
                );
                return backendJson({ data: USER });
            }

            throw new Error(`unexpected URL: ${url}`);
        });

        const response = await meRoute(
            makeRequest("/api/auth/me", {
                method: "GET",
                cookie: `nova_access_token=${expired}; nova_refresh_token=refresh-token-1`,
            }),
            undefined,
        );

        expect(refreshCalls).toBe(1);
        expect(meCalls).toBe(1);
        expect(response.status).toBe(200);
        expect(cookieValue(response, "nova_access_token")).toBe(
            "access-token-2",
        );
        expect(cookieValue(response, "nova_refresh_token")).toBe(
            "refresh-token-2",
        );
        expect(JSON.stringify(await response.json())).not.toContain(
            "access-token-2",
        );
    });

    it("refreshes once after a backend 401 and retries once", async () => {
        const accessToken = validAccessToken();
        let meCalls = 0;
        let refreshCalls = 0;
        mockBackend(async (url, init) => {
            if (url === "http://api.test/auth/refresh") {
                refreshCalls += 1;
                return refreshBackendResponse(
                    "access-token-2",
                    "refresh-token-2",
                );
            }

            if (url === "http://api.test/users/me") {
                meCalls += 1;

                if (meCalls === 1) {
                    expect(header(init, "authorization")).toBe(
                        `Bearer ${accessToken}`,
                    );
                    return backendJson(
                        { error: { code: "UNAUTHORIZED" } },
                        { status: 401 },
                    );
                }

                expect(header(init, "authorization")).toBe(
                    "Bearer access-token-2",
                );
                return backendJson({ data: USER });
            }

            throw new Error(`unexpected URL: ${url}`);
        });

        const response = await meRoute(
            makeRequest("/api/auth/me", {
                method: "GET",
                cookie: `nova_access_token=${accessToken}; nova_refresh_token=refresh-token-1`,
            }),
            undefined,
        );

        expect(refreshCalls).toBe(1);
        expect(meCalls).toBe(2);
        expect(response.status).toBe(200);
        expect(cookieValue(response, "nova_refresh_token")).toBe(
            "refresh-token-2",
        );
    });

    it("prevents refresh loops when the retried request still returns 401", async () => {
        const accessToken = validAccessToken();
        let meCalls = 0;
        let refreshCalls = 0;
        mockBackend(async (url) => {
            if (url === "http://api.test/auth/refresh") {
                refreshCalls += 1;
                return refreshBackendResponse(
                    "access-token-2",
                    "refresh-token-2",
                );
            }

            if (url === "http://api.test/users/me") {
                meCalls += 1;
                return backendJson(
                    { error: { code: "UNAUTHORIZED" } },
                    { status: 401 },
                );
            }

            throw new Error(`unexpected URL: ${url}`);
        });

        const response = await meRoute(
            makeRequest("/api/auth/me", {
                method: "GET",
                cookie: `nova_access_token=${accessToken}; nova_refresh_token=refresh-token-1`,
            }),
            undefined,
        );

        expect(refreshCalls).toBe(1);
        expect(meCalls).toBe(2);
        expect(response.status).toBe(401);
        expect(foundCookie(response, "nova_access_token")).toContain("Max-Age=0");
        expect(foundCookie(response, "nova_refresh_token")).toContain("Max-Age=0");
    });

    it("clears cookies and does not retry when refresh is rejected", async () => {
        const expired = expiredAccessToken();
        let meCalls = 0;
        let refreshCalls = 0;
        mockBackend(async (url) => {
            if (url === "http://api.test/auth/refresh") {
                refreshCalls += 1;
                return backendJson(
                    {
                        error: {
                            code: "INVALID_CREDENTIALS",
                            message: "Invalid email or password",
                        },
                    },
                    { status: 401 },
                );
            }

            if (url === "http://api.test/users/me") {
                meCalls += 1;
                return backendJson({ data: USER });
            }

            throw new Error(`unexpected URL: ${url}`);
        });

        const response = await meRoute(
            makeRequest("/api/auth/me", {
                method: "GET",
                cookie: `nova_access_token=${expired}; nova_refresh_token=refresh-token-1`,
            }),
            undefined,
        );

        expect(refreshCalls).toBe(1);
        expect(meCalls).toBe(0);
        expect(response.status).toBe(401);
        expect(foundCookie(response, "nova_access_token")).toContain("Max-Age=0");
        expect(foundCookie(response, "nova_refresh_token")).toContain("Max-Age=0");
    });

    it("returns 401 without clearing cookies when both auth cookies are missing", async () => {
        const fetchImpl = mockBackend(() => backendJson({ data: USER }));

        const response = await meRoute(
            makeRequest("/api/auth/me", { method: "GET" }),
            undefined,
        );

        expect(fetchImpl).not.toHaveBeenCalled();
        expect(response.status).toBe(401);
        expect(response.headers.getSetCookie()).toHaveLength(0);
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "UNAUTHORIZED",
                message: "Authentication is required.",
            },
        });
    });
});

describe("requestWithAuth helper", () => {
    it("refreshes at most once with a custom client", async () => {
        let refreshCalls = 0;
        let resourceCalls = 0;
        const fetchImpl = vi.fn<FetchLike>(async (input, init) => {
            const url = String(input);

            if (url === "http://api.test/auth/refresh") {
                refreshCalls += 1;
                expect(header(init ?? {}, "cookie")).toContain(
                    "refreshToken=refresh-1",
                );
                return refreshBackendResponse("access-2", "refresh-2");
            }

            resourceCalls += 1;
            expect(header(init ?? {}, "authorization")).toBe("Bearer access-2");
            return backendJson({ data: { ok: true } });
        });
        const client = createApiClient({
            baseUrl: "http://api.test",
            fetchImpl: fetchImpl as unknown as typeof fetch,
        });
        const request = new Request("http://app.test/api/auth/me", {
            headers: {
                cookie: "nova_access_token=expired-token; nova_refresh_token=refresh-1",
            },
        });

        const result = await requestWithAuth<{ data: { ok: boolean } }>(
            request,
            "/users/me",
            {},
            { client },
        );

        expect(refreshCalls).toBe(1);
        expect(resourceCalls).toBe(1);
        expect(result.data).toEqual({ data: { ok: true } });
        expect(result.refreshed).toBe(true);
        expect(result.tokens).toEqual({
            accessToken: "access-2",
            refreshToken: "refresh-2",
        });
    });

    it("coalesces simultaneous refresh requests for the same refresh cookie", async () => {
        let refreshCalls = 0;
        let resourceCalls = 0;
        const fetchImpl = vi.fn<FetchLike>(async (input, init) => {
            const url = String(input);

            if (url === "http://api.test/auth/refresh") {
                refreshCalls += 1;
                await new Promise((resolve) => setTimeout(resolve, 10));
                return refreshBackendResponse("shared-access", "shared-refresh");
            }

            resourceCalls += 1;
            expect(header(init ?? {}, "authorization")).toBe("Bearer shared-access");
            return backendJson({ data: { ok: true } });
        });
        const client = createApiClient({
            baseUrl: "http://api.test",
            fetchImpl: fetchImpl as unknown as typeof fetch,
        });
        const makeRequest = () => new Request("http://app.test/api/auth/me", {
            headers: {
                cookie: "nova_access_token=expired-token; nova_refresh_token=shared-old-refresh",
            },
        });

        const results = await Promise.all([
            requestWithAuth<{ data: { ok: boolean } }>(makeRequest(), "/users/me", {}, { client }),
            requestWithAuth<{ data: { ok: boolean } }>(makeRequest(), "/users/me", {}, { client }),
        ]);

        expect(refreshCalls).toBe(1);
        expect(resourceCalls).toBe(2);
        expect(results.every((result) => result.tokens?.refreshToken === "shared-refresh")).toBe(true);
    });
});
