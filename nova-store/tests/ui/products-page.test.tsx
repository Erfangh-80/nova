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
    mocks.getProductListing.mockResolvedValue({
        data: [product],
        meta: { page: 3, limit: 20, total: 1, totalPages: 1 },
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
                page: "3",
            }),
        })}</QueryProvider>);

        expect(mocks.getProductListing).toHaveBeenCalledWith({
            page: 3,
            limit: 20,
            sort: "price_asc",
            search: "kettle",
            categoryId: category.id,
        });
        expect(mocks.getPublicCategories).toHaveBeenCalledWith({ page: 1, limit: 100, sort: "name_asc" });
        expect(markup).toContain("value=\"kettle\"");
        expect(markup).toContain("دسته: خانه و آشپزخانه");
        expect(markup).toContain("aria-label=\"فیلترهای فعال\"");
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

        expect(mocks.getProductListing).toHaveBeenCalledWith({ page: 1, limit: 20, sort: "newest" });
        expect(markup).not.toContain("aria-label=\"فیلترهای فعال\"");
        expect(markup).not.toContain("x".repeat(101));
    });
});
