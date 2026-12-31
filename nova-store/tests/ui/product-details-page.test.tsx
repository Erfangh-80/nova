import { renderToStaticMarkup } from "react-dom/server";
import { QueryProvider } from "@/components/providers/query-provider";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";
import type { ApiSchemas } from "@/lib/api/types";

const mocks = vi.hoisted(() => ({
    getPublicProduct: vi.fn(),
    getPublicProductBySlug: vi.fn(),
    getPublicCategory: vi.fn(),
    getProductListing: vi.fn(),
    redirect: vi.fn(),
    notFound: vi.fn(),
}));

vi.mock("@/lib/api/server/catalog", () => ({
    getPublicProduct: mocks.getPublicProduct,
    getPublicProductBySlug: mocks.getPublicProductBySlug,
    getPublicCategory: mocks.getPublicCategory,
    getProductListing: mocks.getProductListing,
}));

vi.mock("next/navigation", () => ({
    notFound: mocks.notFound,
    redirect: mocks.redirect,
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
    images: [],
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
    mocks.getPublicProduct.mockResolvedValue(product);
    mocks.getPublicProductBySlug.mockResolvedValue(product);
    mocks.getPublicCategory.mockResolvedValue(category);
    mocks.getProductListing.mockResolvedValue({
        data: related,
        meta: { page: 1, limit: 9, total: related.length, totalPages: 1 },
    });
    mocks.notFound.mockImplementation(() => {
        throw new Error("NEXT_NOT_FOUND");
    });
}

describe("product details server page", () => {
    it("loads product, category, and same-category products through public catalog cache reads", async () => {
        setupApi();
        const markup = renderToStaticMarkup(
            <QueryProvider>{await ProductPage({ params: Promise.resolve({ slug: product.slug }) })}</QueryProvider>,
        );

        expect(mocks.getPublicProductBySlug).toHaveBeenCalledWith(product.slug);
        expect(mocks.getPublicCategory).toHaveBeenCalledWith(category.id);
        expect(mocks.getProductListing).toHaveBeenCalledWith({
            page: 1,
            limit: 9,
            sort: "newest",
            categoryId: category.id,
        });
        expect(markup).toContain("لوازم آشپزخانه");
        expect(markup).toContain("محصولات مرتبط");
        expect(markup).toContain("توستر دماوند");
        expect(markup).not.toContain(`href="/products/${product.slug}"`);
        expect(markup).toContain(`href="/products/${relatedProduct.slug}"`);
    });

    it("hides related products when filtering out the current product leaves no results", async () => {
        setupApi({ related: [product] });
        const markup = renderToStaticMarkup(
            <QueryProvider>{await ProductPage({ params: Promise.resolve({ slug: product.slug }) })}</QueryProvider>,
        );
        expect(markup).not.toContain("محصولات مرتبط");
    });

    it("uses notFound for a product the API cannot find", async () => {
        mocks.getPublicProductBySlug.mockRejectedValue(
            new ApiError({ status: 404, code: "PRODUCT_NOT_FOUND", message: "Not found" }),
        );
        mocks.notFound.mockImplementation(() => {
            throw new Error("NEXT_NOT_FOUND");
        });

        await expect(
            ProductPage({ params: Promise.resolve({ slug: "missing-product" }) }),
        ).rejects.toThrow("NEXT_NOT_FOUND");
        expect(mocks.notFound).toHaveBeenCalledOnce();
    });

    it("redirects a legacy UUID product URL to the canonical slug after the slug lookup misses", async () => {
        setupApi();
        mocks.getPublicProductBySlug.mockRejectedValueOnce(
            new ApiError({ status: 404, code: "PRODUCT_NOT_FOUND", message: "Not found" }),
        );
        mocks.redirect.mockImplementation((href: string) => { throw new Error(`NEXT_REDIRECT:${href}`); });

        await expect(ProductPage({ params: Promise.resolve({ slug: product.id }) }))
            .rejects.toThrow(`NEXT_REDIRECT:/products/${product.slug}`);
        expect(mocks.getPublicProductBySlug).toHaveBeenCalledWith(product.id);
        expect(mocks.getPublicProduct).toHaveBeenCalledWith(product.id);
        expect(mocks.redirect).toHaveBeenCalledWith(`/products/${product.slug}`);
    });
});
