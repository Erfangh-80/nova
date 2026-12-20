import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/errors";
import {
    SessionExpiredError,
    UnauthenticatedError,
} from "@/lib/api/bff/auth-errors";
import { clearAuthCookies } from "@/lib/api/bff/cookies";
import { withBffHandler } from "@/lib/api/bff/handler";

describe("BFF handler foundation", () => {
    beforeEach(() => {
        process.env.NOVA_API_URL = "http://api.test";
        process.env.NOVA_APP_ORIGIN = "https://app.test";
    });

    afterEach(() => {
        delete process.env.NOVA_API_URL;
        delete process.env.NOVA_APP_ORIGIN;
    });

    it("runs safe-method handlers without an Origin header", async () => {
        const handler = withBffHandler(async () => {
            return new Response(JSON.stringify({ data: { ok: true } }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            });
        });

        const response = await handler(new Request("https://app.test/api/test"), undefined);

        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("no-store");
        await expect(response.json()).resolves.toEqual({ data: { ok: true } });
    });

    it("rejects unsafe requests without a trusted Origin", async () => {
        let called = false;
        const handler = withBffHandler(async () => {
            called = true;
            return new Response(null, { status: 204 });
        });

        const missing = await handler(
            new Request("https://app.test/api/test", { method: "POST" }),
            undefined,
        );
        const wrong = await handler(
            new Request("https://app.test/api/test", {
                method: "POST",
                headers: { Origin: "https://evil.test" },
            }),
            undefined,
        );
        const allowed = await handler(
            new Request("https://app.test/api/test", {
                method: "POST",
                headers: { Origin: "https://app.test" },
            }),
            undefined,
        );

        expect(missing.status).toBe(403);
        expect(wrong.status).toBe(403);
        await expect(missing.json()).resolves.toEqual({
            error: {
                code: "INVALID_ORIGIN",
                message: "The request origin is not allowed.",
            },
        });
        expect(allowed.status).toBe(204);
        expect(called).toBe(true);
    });

    it.each(["POST", "PUT", "PATCH", "DELETE"])(
        "requires Origin for %s requests",
        async (method) => {
            const handler = withBffHandler(async () => new Response(null, { status: 204 }));
            const response = await handler(
                new Request("https://app.test/api/test", { method }),
                undefined,
            );

            expect(response.status).toBe(403);
        },
    );

    it.each([
        "/api/auth/login",
        "/api/auth/register",
        "/api/auth/refresh",
        "/api/auth/logout",
    ])("does not exempt auth endpoint %s from Origin validation", async (path) => {
        const handler = withBffHandler(async () => new Response(null, { status: 204 }));
        const response = await handler(
            new Request(`https://app.test${path}`, { method: "POST" }),
            undefined,
        );

        expect(response.status).toBe(403);
    });

    it("rejects null and malformed Origin headers", async () => {
        const handler = withBffHandler(async () => new Response(null, { status: 204 }));

        for (const origin of ["null", "not-a-url", "https://evil.test", "https://app.test:444"]) {
            const response = await handler(
                new Request("https://app.test/api/test", {
                    method: "POST",
                    headers: { Origin: origin },
                }),
                undefined,
            );

            expect(response.status).toBe(403);
        }
    });

    it("checks Sec-Fetch-Site when the browser sends it", async () => {
        const handler = withBffHandler(async () => new Response(null, { status: 204 }));
        const makeRequest = (fetchSite?: string) =>
            new Request("https://app.test/api/test", {
                method: "POST",
                headers: {
                    Origin: "https://app.test",
                    ...(fetchSite ? { "Sec-Fetch-Site": fetchSite } : {}),
                },
            });

        const crossSite = await handler(makeRequest("cross-site"), undefined);
        const sameSite = await handler(makeRequest("same-site"), undefined);
        const none = await handler(makeRequest("none"), undefined);
        const sameOrigin = await handler(makeRequest("same-origin"), undefined);
        const missing = await handler(makeRequest(), undefined);

        expect(crossSite.status).toBe(403);
        expect(sameSite.status).toBe(403);
        expect(none.status).toBe(403);
        expect(sameOrigin.status).toBe(204);
        expect(missing.status).toBe(204);
    });

    it("preserves safe 4xx API errors with field details", async () => {
        const handler = withBffHandler(async () => {
            throw new ApiError({
                status: 422,
                code: "VALIDATION_ERROR",
                message: "Invalid input",
                fieldErrors: { email: ["Invalid email"] },
                formErrors: ["Form is invalid"],
            });
        });

        const response = await handler(
            new Request("https://app.test/api/test"),
            undefined,
        );

        expect(response.status).toBe(422);
        expect(response.headers.get("cache-control")).toBe("no-store");
        await expect(response.json()).resolves.toEqual({
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid input",
                fieldErrors: { email: ["Invalid email"] },
                formErrors: ["Form is invalid"],
            },
        });
    });

    it("maps upstream 5xx and unknown errors safely", async () => {
        const upstreamHandler = withBffHandler(async () => {
            throw new ApiError({
                status: 500,
                code: "INTERNAL_SERVER_ERROR",
                message: "database password leaked",
            });
        });
        const unknownHandler = withBffHandler(async () => {
            throw new Error("internal stack detail");
        });

        const upstream = await upstreamHandler(
            new Request("https://app.test/api/test"),
            undefined,
        );
        const unknown = await unknownHandler(
            new Request("https://app.test/api/test"),
            undefined,
        );

        expect(upstream.status).toBe(502);
        const upstreamBody = await upstream.json();
        expect(upstreamBody.error.code).toBe("UPSTREAM_ERROR");
        expect(JSON.stringify(upstreamBody)).not.toContain("leaked");
        expect(JSON.stringify(upstreamBody)).not.toContain("password");

        expect(unknown.status).toBe(500);
        const unknownBody = await unknown.json();
        expect(unknownBody.error.code).toBe("INTERNAL_ERROR");
        expect(JSON.stringify(unknownBody)).not.toContain("internal stack");
    });

    it("returns 401 for missing and expired sessions and clears both expired cookies", async () => {
        const unauthenticatedHandler = withBffHandler(async () => {
            throw new UnauthenticatedError();
        });
        const expiredHandler = withBffHandler(async () => {
            throw new SessionExpiredError();
        });

        const unauthenticated = await unauthenticatedHandler(
            new Request("https://app.test/api/test"),
            undefined,
        );
        const expired = await expiredHandler(
            new Request("https://app.test/api/test"),
            undefined,
        );

        expect(unauthenticated.status).toBe(401);
        await expect(unauthenticated.json()).resolves.toEqual({
            error: {
                code: "UNAUTHORIZED",
                message: "Authentication is required.",
            },
        });
        expect(unauthenticated.headers.getSetCookie()).toHaveLength(0);

        expect(expired.status).toBe(401);
        const setCookies = expired.headers.getSetCookie();
        expect(setCookies).toHaveLength(2);
        expect(setCookies[0]).toContain("nova_access_token=;");
        expect(setCookies[1]).toContain("nova_refresh_token=;");
        expect(setCookies[0]).toContain("Max-Age=0");
        expect(setCookies[1]).toContain("Max-Age=0");
    });

    it("exposes cookie clearing helper for handlers", () => {
        const response = clearAuthCookies(new Response(null), false);
        const setCookies = response.headers.getSetCookie();

        expect(setCookies).toHaveLength(2);
        expect(setCookies[0]).toContain("nova_access_token=;");
        expect(setCookies[1]).toContain("nova_refresh_token=;");
    });
});
