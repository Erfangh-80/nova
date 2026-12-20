import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ApiSchemas } from "@/lib/api/types";

const mocks = vi.hoisted(() => ({ getNovaApiClient: vi.fn() }));

vi.mock("@/lib/api/server/client", () => ({
    getNovaApiClient: mocks.getNovaApiClient,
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
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
} satisfies ApiSchemas["Product"];

function setupApi() {
    const get = vi.fn(async (path: string) => {
        if (path === "/products") {
            return { data: { data: [product], meta: { page: 3, limit: 20, total: 1, totalPages: 1 } } };
        }
        if (path === "/categories") {
            return { data: { data: [category], meta: { page: 1, limit: 100, total: 1, totalPages: 1 } } };
        }
        throw new Error(`Unexpected endpoint ${path}`);
    });
    mocks.getNovaApiClient.mockReturnValue({ get });
    return get;
}

describe("product listing server page", () => {
    it("validates URL filters and requests the matching API page", async () => {
        const get = setupApi();
        const markup = renderToStaticMarkup(await ProductsPage({
            searchParams: Promise.resolve({
                search: "  kettle  ",
                categoryId: category.id,
                sort: "price_asc",
                page: "3",
            }),
        }));

        expect(get).toHaveBeenCalledWith("/products", {
            query: {
                page: 3,
                limit: 20,
                sort: "price_asc",
                search: "kettle",
                categoryId: category.id,
            },
            next: { revalidate: 60 },
        });
        expect(markup).toContain("value=\"kettle\"");
        expect(markup).toContain("دسته: خانه و آشپزخانه");
        expect(markup).toContain("aria-label=\"فیلترهای فعال\"");
    });

    it("ignores unsupported sort and malformed filters instead of forwarding them", async () => {
        const get = setupApi();
        const markup = renderToStaticMarkup(await ProductsPage({
            searchParams: Promise.resolve({
                search: "x".repeat(101),
                categoryId: "not-a-category-id",
                sort: "popular",
                page: "-8",
            }),
        }));

        expect(get).toHaveBeenCalledWith("/products", {
            query: { page: 1, limit: 20, sort: "newest" },
            next: { revalidate: 60 },
        });
        expect(markup).not.toContain("aria-label=\"فیلترهای فعال\"");
        expect(markup).not.toContain("x".repeat(101));
    });
});
