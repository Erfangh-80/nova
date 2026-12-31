import { renderToStaticMarkup } from "react-dom/server";
import { QueryProvider } from "@/components/providers/query-provider";
import { describe, expect, it, vi } from "vitest";
import type { ApiSchemas } from "@/lib/api/types";

const mocks = vi.hoisted(() => ({
    getProductListing: vi.fn(),
    getPublicCategories: vi.fn(),
}));

vi.mock("@/lib/api/server/catalog", () => ({
    getProductListing: mocks.getProductListing,
    getPublicCategories: mocks.getPublicCategories,
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: vi.fn() }),
}));

import ProductsPage from "@/app/(store)/products/page";

const category = {
    id: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    name: "خانه و آشپزخانه",
    slug: "khane-va-ashpazkhane",
    description: null,
    parentId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
} satisfies ApiSchemas["Category"];

const product = {
    id: "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f5a",
    name: "محصول واقعی",
    slug: "real-product",
    description: null,
    price: "1250000",
    stock: 3,
    status: "PUBLISHED",
    isActive: true,
    categoryId: category.id,
    images: [],
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
} satisfies ApiSchemas["Product"];

function setupApi() {
    mocks.getProductListing.mockClear();
    mocks.getPublicCategories.mockClear();
    mocks.getProductListing.mockResolvedValue({
        data: [product],
        meta: { page: 3, limit: 20, total: 1, totalPages: 1 },
        priceBounds: { minPrice: "50000", maxPrice: "9000000" },
    });
    mocks.getPublicCategories.mockResolvedValue({
        data: [category],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
}

describe("product listing server page", () => {
    it("validates URL filters and requests the exact cached API query", async () => {
        setupApi();
        const markup = renderToStaticMarkup(<QueryProvider>{await ProductsPage({
            searchParams: Promise.resolve({
                search: "  kettle  ",
                categoryId: category.id,
                sort: "price_asc",
                minPrice: "100000",
                maxPrice: "200000",
                page: "3",
            }),
        })}</QueryProvider>);

        expect(mocks.getProductListing).toHaveBeenCalledWith({
            page: 3,
            limit: 20,
            sort: "price_asc",
            search: "kettle",
            categoryIds: [category.id],
            minPrice: "100000",
            maxPrice: "200000",
            includePriceBounds: true,
        });
        expect(mocks.getPublicCategories).toHaveBeenCalledWith({ page: 1, limit: 100, sort: "name_asc" });
        expect(markup).toContain("value=\"kettle\"");
        expect(markup).toContain("دسته: خانه و آشپزخانه");
        expect(markup).toContain("aria-label=\"فیلترهای فعال\"");
        expect(markup).toContain("min=\"50000\"");
        expect(markup).toContain("max=\"9000000\"");
        const minimumHandle = markup.match(/<input aria-label="دستگیره حداقل قیمت"[^>]*>/)?.[0];
        expect(minimumHandle).toBeDefined();
        expect(minimumHandle).toContain("disabled");
        expect(markup).toContain("value=\"۱۰۰٬۰۰۰\"");
        expect(markup).toContain("value=\"۲۰۰٬۰۰۰\"");
    });

    it("canonicalizes decimal URL prices to the displayed integer Toman values before requesting the API", async () => {
        setupApi();
        const markup = renderToStaticMarkup(<QueryProvider>{await ProductsPage({
            searchParams: Promise.resolve({
                minPrice: "123456.49",
                maxPrice: "500000.50",
                sort: "newest",
            }),
        })}</QueryProvider>);

        expect(mocks.getProductListing).toHaveBeenCalledWith({
            page: 1,
            limit: 20,
            sort: "newest",
            minPrice: "123456",
            maxPrice: "500001",
            includePriceBounds: true,
        });
        expect(markup).toContain("value=\"۱۲۳٬۴۵۶\"");
        expect(markup).toContain("value=\"۵۰۰٬۰۰۱\"");
    });

    it("restores repeated category and price filters from a shareable URL without duplicates", async () => {
        setupApi();
        const secondCategoryId = "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f";
        await ProductsPage({
            searchParams: Promise.resolve({
                categoryIds: [category.id, category.id, secondCategoryId],
                minPrice: "125000",
                maxPrice: "250000",
                sort: "price_desc",
                page: "2",
            }),
        });

        expect(mocks.getProductListing).toHaveBeenCalledWith({
            page: 2,
            limit: 20,
            sort: "price_desc",
            categoryIds: [category.id, secondCategoryId],
            minPrice: "125000",
            maxPrice: "250000",
            includePriceBounds: true,
        });
    });

    it("ignores unsupported sort and malformed filters instead of forwarding them", async () => {
        setupApi();
        const markup = renderToStaticMarkup(<QueryProvider>{await ProductsPage({
            searchParams: Promise.resolve({
                search: "x".repeat(101),
                categoryId: "not-a-category-id",
                sort: "popular",
                page: "-8",
            }),
        })}</QueryProvider>);

        expect(mocks.getProductListing).toHaveBeenCalledWith({ page: 1, limit: 20, sort: "newest", includePriceBounds: true });
        expect(markup).not.toContain("aria-label=\"فیلترهای فعال\"");
        expect(markup).not.toContain("x".repeat(101));
        expect(markup).toContain("aria-disabled=\"true\"");
    });
});
