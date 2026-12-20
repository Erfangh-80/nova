import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

type FetchLike = (
    input: RequestInfo | URL,
    init?: RequestInit,
) => Promise<Response>;

function makeClient(fetchImpl: ReturnType<typeof vi.fn<FetchLike>>) {
    return createApiClient({
        baseUrl: "http://api.test",
        fetchImpl: fetchImpl as unknown as typeof fetch,
    });
}

describe("createApiClient", () => {
    it("returns parsed JSON data and response metadata", async () => {
        const fetchImpl = vi.fn<FetchLike>().mockResolvedValueOnce(
            Response.json({ data: { id: "p1", name: "Phone" } }),
        );
        const client = makeClient(fetchImpl);

        const result = await client.get<{ data: { id: string; name: string } }>(
            "/products/p1",
        );

        expect(result.status).toBe(200);
        expect(result.data).toEqual({ data: { id: "p1", name: "Phone" } });
        expect(result.headers.get("content-type")).toContain("application/json");
        expect(fetchImpl.mock.calls[0]?.[0]).toBe(
            "http://api.test/products/p1",
        );
    });

    it("builds URLs with serialized query parameters", async () => {
        const fetchImpl = vi.fn<FetchLike>().mockResolvedValueOnce(
            Response.json({ data: [] }),
        );
        const client = makeClient(fetchImpl);

        await client.get("/products", {
            query: {
                page: 2,
                limit: 20,
                search: "phone",
                categoryId: undefined,
                sort: null,
                tags: ["a", "b"],
            },
        });

        expect(fetchImpl.mock.calls[0]?.[0]).toBe(
            "http://api.test/products?page=2&limit=20&search=phone&tags=a&tags=b",
        );
    });

    it("forwards Next.js revalidation metadata to server fetch", async () => {
        const fetchImpl = vi.fn<FetchLike>().mockResolvedValueOnce(
            Response.json({ data: [] }),
        );
        const client = makeClient(fetchImpl);

        await client.get("/products", { next: { revalidate: 60, tags: ["catalog"] } });

        const init = fetchImpl.mock.calls[0]?.[1] as
            | (RequestInit & { next?: { revalidate?: number; tags?: string[] } })
            | undefined;
        expect(init?.next).toEqual({ revalidate: 60, tags: ["catalog"] });
    });

    it("sends JSON bodies with a JSON Content-Type", async () => {
        const fetchImpl = vi
            .fn<FetchLike>()
            .mockResolvedValueOnce(Response.json({ ok: true }));
        const client = makeClient(fetchImpl);

        await client.post("/items", { body: { name: "Test", count: 2 } });

        const init = fetchImpl.mock.calls[0]?.[1];
        const headers = init?.headers as Headers;
        expect(init?.method).toBe("POST");
        expect(headers.get("content-type")).toBe("application/json");
        expect(init?.body).toBe(JSON.stringify({ name: "Test", count: 2 }));
    });

    it("sends FormData without setting multipart Content-Type", async () => {
        const fetchImpl = vi
            .fn<FetchLike>()
            .mockResolvedValueOnce(Response.json({ ok: true }));
        const client = createApiClient({
            baseUrl: "http://api.test",
            defaultHeaders: { "Content-Type": "application/json" },
            fetchImpl: fetchImpl as unknown as typeof fetch,
        });
        const formData = new FormData();
        formData.set("file", "content");

        await client.post("/upload", { body: formData });

        const init = fetchImpl.mock.calls[0]?.[1];
        const headers = init?.headers as Headers;
        expect(headers.get("content-type")).toBeNull();
        expect(init?.body).toBe(formData);
    });

    it("handles an empty 204 response", async () => {
        const fetchImpl = vi
            .fn<FetchLike>()
            .mockResolvedValueOnce(new Response(null, { status: 204 }));
        const client = makeClient(fetchImpl);

        const result = await client.delete<undefined>("/items/1");

        expect(result.status).toBe(204);
        expect(result.data).toBeUndefined();
    });

    it("handles a non-JSON successful response as text", async () => {
        const fetchImpl = vi.fn<FetchLike>().mockResolvedValueOnce(
            new Response("plain text", {
                status: 200,
                headers: { "content-type": "text/plain" },
            }),
        );
        const client = makeClient(fetchImpl);

        const result = await client.get<string>("/text");

        expect(result.data).toBe("plain text");
    });

    it("normalizes failed HTTP responses into ApiError", async () => {
        const fetchImpl = vi.fn<FetchLike>().mockResolvedValueOnce(
            Response.json(
                {
                    error: {
                        code: "NOT_FOUND",
                        message: "Product not found",
                    },
                },
                { status: 404 },
            ),
        );
        const client = makeClient(fetchImpl);

        const error = await client.get("/products/missing").catch((e) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({
            status: 404,
            code: "NOT_FOUND",
            message: "Product not found",
        });
        expect(error.response?.status).toBe(404);
        expect(error.response?.headers).toBeInstanceOf(Headers);
    });

    it("does not leak internal messages from 500 responses", async () => {
        const fetchImpl = vi.fn<FetchLike>().mockResolvedValueOnce(
            Response.json(
                {
                    error: {
                        code: "INTERNAL_SERVER_ERROR",
                        message: "database password leaked",
                    },
                },
                { status: 500 },
            ),
        );
        const client = makeClient(fetchImpl);

        const error = await client.get("/secret").catch((e) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(500);
        expect(error.code).toBe("INTERNAL_SERVER_ERROR");
        expect(error.message).not.toContain("database password");
        expect(error.message).not.toContain("leaked");
    });

    it("normalizes malformed JSON success responses", async () => {
        const fetchImpl = vi.fn<FetchLike>().mockResolvedValueOnce(
            new Response("not json", {
                status: 200,
                headers: { "content-type": "application/json" },
            }),
        );
        const client = makeClient(fetchImpl);

        const error = await client.get("/broken").catch((e) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect(error.code).toBe("INVALID_RESPONSE");
        expect(error.status).toBe(200);
    });

    it("wraps fetch failures as NETWORK_ERROR", async () => {
        const fetchImpl = vi
            .fn<FetchLike>()
            .mockRejectedValueOnce(new TypeError("fetch failed"));
        const client = makeClient(fetchImpl);

        const error = await client.get("/unreachable").catch((e) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(0);
        expect(error.code).toBe("NETWORK_ERROR");
    });

    it("passes AbortSignal and propagates AbortError without wrapping", async () => {
        const controller = new AbortController();

        const fetchImpl = vi.fn<FetchLike>((_input, init) => {
            return new Promise<Response>((_resolve, reject) => {
                const signal = init?.signal;
                const abort = () => {
                    reject(
                        signal?.reason ??
                            new DOMException("The operation was aborted", "AbortError"),
                    );
                };

                if (signal?.aborted) {
                    abort();
                    return;
                }

                signal?.addEventListener("abort", abort, { once: true });
            });
        });
        const client = makeClient(fetchImpl);

        const promise = client.get("/slow", { signal: controller.signal });
        const handled = promise.catch((e) => e);
        controller.abort();

        const error = await handled;

        expect(fetchImpl.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
        expect(error).not.toBeInstanceOf(ApiError);
        expect(error.name).toBe("AbortError");
    });
});
