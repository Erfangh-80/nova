import { afterEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidateTag }));
import { GET as cartRoute } from "@/app/api/cart/route";
import { PATCH as passwordRoute } from "@/app/api/users/me/password/route";
import { PATCH as adminStatusRoute } from "@/app/api/admin/orders/[orderId]/status/route";
import { GET as adminProductsRoute } from "@/app/api/admin/products/route";
import { POST as productCreateRoute } from "@/app/api/products/route";
import { PATCH as productRoutePatch, DELETE as productRouteDelete } from "@/app/api/products/[id]/route";
import { GET as productBySlugRoute } from "@/app/api/products/slug/[slug]/route";
import { GET as productMediaRoute } from "@/app/api/media/products/[imageId]/route";
import { PATCH as productImageRoute, DELETE as productImageDeleteRoute } from "@/app/api/products/[id]/images/[imageId]/route";
import { PUT as productImageReplaceRoute } from "@/app/api/products/[id]/images/[imageId]/file/route";
import { PATCH as productImagePrimaryRoute } from "@/app/api/products/[id]/images/[imageId]/primary/route";
import { PATCH as productImageOrderRoute } from "@/app/api/products/[id]/images/order/route";

const token = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: "user-1", exp: Math.floor(Date.now() / 1000) + 600 })).toString("base64url")}.sig`;
const cookie = `nova_access_token=${encodeURIComponent(token)}`;
const origin = "https://store.test";

afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NOVA_API_URL;
    delete process.env.NOVA_APP_ORIGIN;
});

describe("documented API BFF integrations", () => {
    it("clears both storefront session cookies after the backend revokes password-change sessions", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            expect(String(input)).toBe("https://api.test/users/me/password");
            expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${token}`);
            expect(init?.method).toBe("PATCH");
            expect(JSON.parse(String(init?.body))).toEqual({ currentPassword: "old-password", newPassword: "new-password", confirmNewPassword: "new-password" });
            return new Response(null, { status: 204 });
        });
        vi.stubGlobal("fetch", fetchMock);
        const response = await passwordRoute(new Request("https://store.test/api/users/me/password", {
            method: "PATCH",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
            body: JSON.stringify({ currentPassword: "old-password", newPassword: "new-password", confirmNewPassword: "new-password" }),
        }), {});
        expect(response.status).toBe(204);
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(response.headers.get("set-cookie")).toContain("nova_access_token=; Path=/; Max-Age=0");
        expect(response.headers.get("set-cookie")).toContain("nova_refresh_token=; Path=/; Max-Age=0");
        expect(fetchMock).toHaveBeenCalledOnce();
    });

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

    it("proxies the admin-only product list with its filter query and bearer token", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            expect(String(input)).toBe("https://api.test/admin/products?status=DRAFT&isActive=false&page=2");
            expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${token}`);
            return Response.json({ data: [], meta: { page: 2, limit: 20, total: 0, totalPages: 0 } });
        });
        vi.stubGlobal("fetch", fetchMock);
        const response = await adminProductsRoute(new Request("https://store.test/api/admin/products?status=DRAFT&isActive=false&page=2", { headers: { Cookie: cookie } }), {});
        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(fetchMock).toHaveBeenCalledOnce();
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

    it("forwards a multipart product payload and leaves the public cache alone for a draft", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        revalidateTag.mockClear();
        process.env.NOVA_APP_ORIGIN = origin;
        const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
            expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${token}`);
            expect(new Headers(init?.headers).get("content-type")).toBeNull();
            expect(init?.body).toBeInstanceOf(FormData);
            const form = init?.body as FormData;
            expect(form.get("product")).toBe("{\"name\":\"camera\"}");
            expect(form.get("altTexts")).toBe("[\"front\"]");
            expect(form.get("primaryIndex")).toBe("0");
            expect(form.getAll("images")).toHaveLength(1);
            return Response.json({ data: { id: "product-1", status: "DRAFT", isActive: true, images: [] } }, { status: 201 });
        });
        vi.stubGlobal("fetch", fetchMock);
        const form = new FormData();
        form.append("product", JSON.stringify({ name: "camera" }));
        form.append("altTexts", JSON.stringify(["front"]));
        form.append("primaryIndex", "0");
        form.append("images", new Blob(["image-bytes"], { type: "image/png" }), "front.png");
        const response = await productCreateRoute(new Request("https://store.test/api/products", {
            method: "POST",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin" },
            body: form,
        }), {});
        expect(response.status).toBe(201);
        expect(fetchMock).toHaveBeenCalledOnce();
        expect(revalidateTag).not.toHaveBeenCalled();
    });

    it("proxies public product detail reads using the explicit slug endpoint", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        const slug = "wireless-headphones";
        const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
            expect(String(input)).toBe(`https://api.test/products/slug/${slug}`);
            return Response.json({ data: { id: "product-id", slug } });
        });
        vi.stubGlobal("fetch", fetchMock);
        const response = await productBySlugRoute(
            new Request(`https://store.test/api/products/slug/${slug}`),
            { params: Promise.resolve({ slug }) },
        );
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ data: { id: "product-id", slug } });
        expect(fetchMock).toHaveBeenCalledOnce();
    });

    it("immediately expires public catalog entries for a published, active product creation", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        revalidateTag.mockClear();
        vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { id: "product-2", status: "PUBLISHED", isActive: true } }, { status: 201 })));
        const response = await productCreateRoute(new Request("https://store.test/api/products", {
            method: "POST",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
            body: JSON.stringify({ name: "Public product" }),
        }), {});
        expect(response.status).toBe(201);
        expect(revalidateTag.mock.calls).toEqual([
            ["catalog:products", { expire: 0 }],
            ["catalog:product:product-2", { expire: 0 }],
        ]);
    });

    it("expires storefront product caches after a successful metadata update", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        revalidateTag.mockClear();
        const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
        vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { id: productId, status: "DRAFT", isActive: true } })));
        const response = await productRoutePatch(new Request(`https://store.test/api/products/${productId}`, {
            method: "PATCH",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
            body: JSON.stringify({ status: "DRAFT" }),
        }), { params: Promise.resolve({ id: productId }) });
        expect(response.status).toBe(200);
        expect(revalidateTag.mock.calls).toEqual([
            ["catalog:products", { expire: 0 }],
            [`catalog:product:${productId}`, { expire: 0 }],
        ]);
    });

    it("expires the catalog and every product-image content tag after full product deletion", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        revalidateTag.mockClear();
        const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
        const imageIds = ["cccccccc-cccc-4ccc-8ccc-cccccccccccc", "dddddddd-dddd-4ddd-8ddd-dddddddddddd"];
        vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { id: productId, deleted: true, imageIds } })));
        const response = await productRouteDelete(new Request(`https://store.test/api/products/${productId}`, {
            method: "DELETE",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin" },
        }), { params: Promise.resolve({ id: productId }) });
        expect(response.status).toBe(200);
        expect(revalidateTag.mock.calls).toEqual([
            ["catalog:products", { expire: 0 }],
            [`catalog:product:${productId}`, { expire: 0 }],
            [`product-image:${imageIds[0]}`, { expire: 0 }],
            [`product-image:${imageIds[1]}`, { expire: 0 }],
        ]);
    });

    it("invalidates only the changed image bytes for replace and delete operations", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
        const imageId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
        vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { id: imageId } })));
        revalidateTag.mockClear();
        const replacementBody = new FormData();
        replacementBody.append("file", new Blob(["replacement"], { type: "image/webp" }), "image.webp");
        const replacement = await productImageReplaceRoute(new Request(`https://store.test/api/products/${productId}/images/${imageId}/file`, {
            method: "PUT",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin" },
            body: replacementBody,
        }), { params: Promise.resolve({ id: productId, imageId }) });
        expect(replacement.status).toBe(200);
        expect(revalidateTag.mock.calls).toEqual([
            ["catalog:products", { expire: 0 }],
            [`catalog:product:${productId}`, { expire: 0 }],
            [`product-image:${imageId}`, { expire: 0 }],
        ]);

        revalidateTag.mockClear();
        const deleted = await productImageDeleteRoute(new Request(`https://store.test/api/products/${productId}/images/${imageId}`, {
            method: "DELETE",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin" },
        }), { params: Promise.resolve({ id: productId, imageId }) });
        expect(deleted.status).toBe(200);
        expect(revalidateTag.mock.calls).toContainEqual([`product-image:${imageId}`, { expire: 0 }]);
    });

    it("does not invalidate image bytes when only primary selection or order metadata changes", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
        const imageId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
        vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: { id: imageId } })));

        revalidateTag.mockClear();
        const primary = await productImagePrimaryRoute(new Request(`https://store.test/api/products/${productId}/images/${imageId}/primary`, {
            method: "PATCH",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin" },
        }), { params: Promise.resolve({ id: productId, imageId }) });
        expect(primary.status).toBe(200);
        expect(revalidateTag.mock.calls).toEqual([
            ["catalog:products", { expire: 0 }],
            [`catalog:product:${productId}`, { expire: 0 }],
        ]);

        revalidateTag.mockClear();
        const order = await productImageOrderRoute(new Request(`https://store.test/api/products/${productId}/images/order`, {
            method: "PATCH",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
            body: JSON.stringify({ imageIds: [imageId] }),
        }), { params: Promise.resolve({ id: productId }) });
        expect(order.status).toBe(200);
        expect(revalidateTag.mock.calls).toEqual([
            ["catalog:products", { expire: 0 }],
            [`catalog:product:${productId}`, { expire: 0 }],
        ]);
    });

    it("revalidates catalog and media cache tags after a successful image mutation", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        process.env.NOVA_APP_ORIGIN = origin;
        revalidateTag.mockClear();
        const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
        const imageId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
        const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
            expect(String(input)).toBe(`https://api.test/products/${productId}/images/${imageId}`);
            return Response.json({ data: { id: imageId, altText: "front view" } });
        });
        vi.stubGlobal("fetch", fetchMock);
        const response = await productImageRoute(new Request(`https://store.test/api/products/${productId}/images/${imageId}`, {
            method: "PATCH",
            headers: { Cookie: cookie, Origin: origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
            body: JSON.stringify({ altText: "front view" }),
        }), { params: Promise.resolve({ id: productId, imageId }) });
        expect(response.status).toBe(200);
        expect(revalidateTag.mock.calls).toEqual([
            ["catalog:products", { expire: 0 }],
            [`catalog:product:${productId}`, { expire: 0 }],
        ]);
    });

    it("proxies public media with its WebP content type and cache headers", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        const imageId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
        const bytes = new Uint8Array([82, 73, 70, 70, 4, 0, 0, 0, 87, 69, 66, 80]);
        const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            expect(String(input)).toBe(`https://api.test/media/products/${imageId}`);
            expect((init as RequestInit & { next?: unknown }).next).toEqual({ revalidate: 300, tags: ["product-images", `product-image:${imageId}`] });
            return new Response(bytes, { status: 200, headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff" } });
        });
        vi.stubGlobal("fetch", fetchMock);
        const response = await productMediaRoute(new Request(`https://store.test/api/media/products/${imageId}`), { params: Promise.resolve({ imageId }) });
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain("image/webp");
        expect(response.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
        expect(response.headers.get("x-content-type-options")).toBe("nosniff");
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
    });

    it("rejects malformed media IDs without contacting the API", async () => {
        process.env.NOVA_API_URL = "https://api.test";
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);
        const imageId = "../../private";
        const response = await productMediaRoute(new Request("https://store.test/api/media/products/invalid"), { params: Promise.resolve({ imageId }) });
        expect(response.status).toBe(400);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
