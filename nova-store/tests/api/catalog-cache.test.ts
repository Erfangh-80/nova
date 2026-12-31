import { beforeEach, describe, expect, it, vi } from "vitest";
const cacheMocks = vi.hoisted(() => ({
    get: vi.fn(),
    cacheLife: vi.fn(),
    cacheTag: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
    cacheLife: cacheMocks.cacheLife,
    cacheTag: cacheMocks.cacheTag,
}));
vi.mock("@/lib/api/server/client", () => ({
    getNovaApiClient: () => ({ get: cacheMocks.get }),
}));

import {
    getHomepageProducts,
    getProductListing,
    getPublicCategories,
    getAllPublicCategories,
    getPublicCategory,
    getPublicProduct,
    getPublicProductBySlug,
    PUBLIC_CATALOG_CACHE_POLICY,
} from "@/lib/api/server/catalog";

describe("public catalog cache policy", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        cacheMocks.get.mockImplementation(async (path: string) => {
            if (path === "/categories") return { data: { data: [], meta: {} } };
            if (path.startsWith("/categories/")) return { data: { data: {} } };
            if (path === "/products") return { data: { data: [], meta: {} } };
            if (path.startsWith("/products/")) return { data: { data: {} } };
            throw new Error(`Unexpected endpoint ${path}`);
        });
    });

    it("uses the requested revalidation targets", () => {
        expect(PUBLIC_CATALOG_CACHE_POLICY).toEqual({
            categories: { staleSeconds: 300, revalidateSeconds: 1800, expireSeconds: 86400 },
            homepageProducts: { staleSeconds: 60, revalidateSeconds: 300, expireSeconds: 3600 },
            productListing: { staleSeconds: 60, revalidateSeconds: 120, expireSeconds: 3600 },
            productDetails: { staleSeconds: 30, revalidateSeconds: 90, expireSeconds: 1800 },
        });
    });

    it("keeps every list parameter in the request passed to the query-keyed cache scope", async () => {
        const listing = { page: 4, limit: 20, search: "headphones", categoryIds: ["category-a", "category-b"], minPrice: "100000", maxPrice: "500000", sort: "price_desc" as const };
        await getProductListing(listing);
        await getProductListing({ ...listing, page: 5 });

        expect(cacheMocks.get).toHaveBeenNthCalledWith(1, "/products", { query: listing });
        expect(cacheMocks.get).toHaveBeenNthCalledWith(2, "/products", { query: { ...listing, page: 5 } });
        expect(cacheMocks.cacheTag).toHaveBeenCalledWith("catalog:products");
        expect(cacheMocks.cacheLife).toHaveBeenCalledWith({ stale: 60, revalidate: 120, expire: 3600 });
    });

    it("uses separate homepage lifetimes and preserves supported collection query values", async () => {
        const query = { page: 2, limit: 12, sort: "newest" as const };
        await getHomepageProducts(query);

        expect(cacheMocks.get).toHaveBeenCalledWith("/products", { query });
        expect(cacheMocks.cacheLife).toHaveBeenCalledWith({ stale: 60, revalidate: 300, expire: 3600 });
        expect(cacheMocks.cacheTag).toHaveBeenCalledWith("catalog:products");
    });

    it("loads every category page through the cached public category query", async () => {
        cacheMocks.get.mockImplementation(async (_path: string, options?: { query?: { page: number } }) => {
            const page = options?.query?.page ?? 1;
            return {
                data: {
                    data: [`category-${page}`],
                    meta: { totalPages: 2 },
                },
            };
        });

        await expect(getAllPublicCategories()).resolves.toEqual(["category-1", "category-2"]);
        expect(cacheMocks.get).toHaveBeenNthCalledWith(1, "/categories", {
            query: { page: 1, limit: 100, sort: "name_asc" },
        });
        expect(cacheMocks.get).toHaveBeenNthCalledWith(2, "/categories", {
            query: { page: 2, limit: 100, sort: "name_asc" },
        });
    });

    it("tags categories and product detail entries by entity ID", async () => {
        await getPublicCategories({ page: 1, limit: 100, sort: "name_asc", parentId: "null" });
        await getPublicCategory("category-id");
        await getPublicProduct("product-id");
        await getPublicProductBySlug("wireless-headphones");

        expect(cacheMocks.get).toHaveBeenCalledWith("/categories", {
            query: { page: 1, limit: 100, sort: "name_asc", parentId: "null" },
        });
        expect(cacheMocks.get).toHaveBeenCalledWith("/categories/category-id");
        expect(cacheMocks.get).toHaveBeenCalledWith("/products/product-id");
        expect(cacheMocks.get).toHaveBeenCalledWith("/products/slug/wireless-headphones");
        expect(cacheMocks.cacheTag).toHaveBeenCalledWith("catalog:categories");
        expect(cacheMocks.cacheTag).toHaveBeenCalledWith("catalog:categories", "catalog:category:category-id");
        expect(cacheMocks.cacheTag).toHaveBeenCalledWith("catalog:products", "catalog:product:product-id");
        expect(cacheMocks.cacheTag).toHaveBeenCalledWith("catalog:products", "catalog:product-slug:wireless-headphones");
        expect(cacheMocks.cacheLife).toHaveBeenCalledWith({ stale: 30, revalidate: 90, expire: 1800 });
    });
});
