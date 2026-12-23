import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as cartRoute } from "@/app/api/cart/route";
import { PATCH as adminStatusRoute } from "@/app/api/admin/orders/[orderId]/status/route";

const token = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: "user-1", exp: Math.floor(Date.now() / 1000) + 600 })).toString("base64url")}.sig`;
const cookie = `nova_access_token=${encodeURIComponent(token)}`;
const origin = "https://store.test";

afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NOVA_API_URL;
    delete process.env.NOVA_APP_ORIGIN;
});

describe("documented API BFF integrations", () => {
    it("forwards authenticated customer reads without exposing the HttpOnly token", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
            expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${token}`);
            return Response.json({ data: { id: "cart-1", items: [], totalQuantity: 0, totalPrice: "0.00" } });
        });
        vi.stubGlobal("fetch", fetchMock);
        const response = await cartRoute(new Request("https://store.test/api/cart", { headers: { Cookie: cookie } }), {});
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ data: { id: "cart-1", items: [], totalQuantity: 0, totalPrice: "0.00" } });
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(response.headers.get("set-cookie")).toBeNull();
    });

    it("does not bypass backend admin authorization for order status changes", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        const fetchMock = vi.fn(async () => Response.json({ error: { code: "FORBIDDEN", message: "Forbidden" } }, { status: 403 }));
        vi.stubGlobal("fetch", fetchMock);
        const response = await adminStatusRoute(new Request("https://store.test/api/admin/orders/order-1/status", {
            method: "PATCH",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
            body: JSON.stringify({ status: "CONFIRMED" }),
        }), { params: Promise.resolve({ orderId: "order-1" }) });
        expect(response.status).toBe(403);
        expect(fetchMock).toHaveBeenCalledOnce();
        expect(await response.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
    });
});
