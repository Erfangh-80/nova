import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";
import type { ApiSchemas } from "@/lib/api/types";

const mocks = vi.hoisted(() => ({ getNovaApiClient: vi.fn(), notFound: vi.fn() }));

vi.mock("@/lib/api/server/client", () => ({
    getNovaApiClient: mocks.getNovaApiClient,
}));

vi.mock("next/navigation", () => ({
    notFound: mocks.notFound,
}));

import ProductPage from "@/app/(store)/products/[slug]/page";

const product = {
    id: "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f5a",
    name: "کتری برقی دماوند",
    slug: "kettle-damavand",
    description: "توضیحات ثبت‌شدهٔ کتری.",
    price: "2490000",
    stock: 9,
    status: "PUBLISHED",
    isActive: true,
    categoryId: "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
} satisfies ApiSchemas["Product"];

const category = {
    id: product.categoryId,
    name: "لوازم آشپزخانه",
    slug: "lavazem-ashpazkhane",
    description: null,
    parentId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
} satisfies ApiSchemas["Category"];

const relatedProduct = {
    ...product,
    id: "e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b",
    name: "توستر دماوند",
    slug: "toaster-damavand",
};

function setupApi({ related = [product, relatedProduct] } = {}) {
    const get = vi.fn(async (path: string) => {
        if (path === `/products/${product.id}`) {
            return { data: { data: product } };
        }
        if (path === `/categories/${category.id}`) {
            return { data: { data: category } };
        }
        if (path === "/products") {
            return { data: { data: related, meta: { page: 1, limit: 9, total: related.length, totalPages: 1 } } };
        }
        throw new Error(`Unexpected endpoint ${path}`);
    });
    mocks.getNovaApiClient.mockReturnValue({ get });
    mocks.notFound.mockImplementation(() => {
        throw new Error("NEXT_NOT_FOUND");
    });
    return get;
}

describe("product details server page", () => {
    it("loads product, category, and same-category products on the server", async () => {
        const get = setupApi();
        const markup = renderToStaticMarkup(
            await ProductPage({ params: Promise.resolve({ slug: product.id }) }),
        );

        expect(get).toHaveBeenCalledWith(`/products/${product.id}`, {
            next: { revalidate: 60 },
        });
        expect(get).toHaveBeenCalledWith(`/categories/${category.id}`, {
            next: { revalidate: 300 },
        });
        expect(get).toHaveBeenCalledWith("/products", {
            query: { page: 1, limit: 9, sort: "newest", categoryId: category.id },
            next: { revalidate: 60 },
        });
        expect(markup).toContain("لوازم آشپزخانه");
        expect(markup).toContain("محصولات مرتبط");
        expect(markup).toContain("توستر دماوند");
        expect(markup).not.toContain(`href="/products/${product.id}"`);
        expect(markup).toContain(`href="/products/${relatedProduct.id}"`);
    });

    it("hides related products when filtering out the current product leaves no results", async () => {
        setupApi({ related: [product] });
        const markup = renderToStaticMarkup(
            await ProductPage({ params: Promise.resolve({ slug: product.id }) }),
        );
        expect(markup).not.toContain("محصولات مرتبط");
    });

    it("uses notFound for a product the API cannot find", async () => {
        const get = vi.fn(async () => {
            throw new ApiError({ status: 404, code: "PRODUCT_NOT_FOUND", message: "Not found" });
        });
        mocks.getNovaApiClient.mockReturnValue({ get });
        mocks.notFound.mockImplementation(() => {
            throw new Error("NEXT_NOT_FOUND");
        });

        await expect(
            ProductPage({ params: Promise.resolve({ slug: "missing-product" }) }),
        ).rejects.toThrow("NEXT_NOT_FOUND");
        expect(mocks.notFound).toHaveBeenCalledOnce();
    });
});
