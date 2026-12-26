import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { QueryProvider } from "@/components/providers/query-provider";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: vi.fn() }),
}));

import { ProductDetail } from "@/features/products/components/product-detail";
import { ProductFilterSidebar } from "@/features/products/components/product-filter-sidebar";
import { ProductsView } from "@/features/products/components/products-view";
import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import {
    buildProductListHref,
    parseProductSort,
} from "@/features/products/utils/product-list-query";
import type { ApiSchemas } from "@/lib/api/types";

const rootCategory = {
    id: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    name: "خانه و آشپزخانه",
    slug: "khane-va-ashpazkhane",
    description: "وسایل کاربردی برای خانه.",
    parentId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
} satisfies ApiSchemas["Category"];

const childCategory = {
    id: "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    name: "لوازم آشپزخانه",
    slug: "lavazem-ashpazkhane",
    description: "ابزارهای آشپزی.",
    parentId: rootCategory.id,
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
} satisfies ApiSchemas["Category"];

const product = {
    id: "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f5a",
    name: "کتری برقی دماوند",
    slug: "kettle-damavand",
    description: "کتری برقی استیل با خاموشی خودکار و پایهٔ چرخان.",
    price: "2490000",
    stock: 9,
    status: "PUBLISHED",
    isActive: true,
    categoryId: childCategory.id,
    images: [],
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
} satisfies ApiSchemas["Product"];

const activeFilters: ProductListFilters = {
    search: "کتری",
    categoryId: childCategory.id,
    sort: "price_desc",
    page: 3,
};

function renderWithQueryProvider(element: ReactNode) {
    return renderToStaticMarkup(<QueryProvider>{element}</QueryProvider>);
}

describe("product browsing filters and detail presentation", () => {
    it("preserves combined search, category, and sort state as filters change", () => {
        const removeCategory = new URL(
            buildProductListHref(activeFilters, { categoryId: null, page: 1 }),
            "https://nova.test",
        );
        expect(removeCategory.searchParams.get("search")).toBe("کتری");
        expect(removeCategory.searchParams.get("sort")).toBe("price_desc");
        expect(removeCategory.searchParams.has("categoryId")).toBe(false);
        expect(removeCategory.searchParams.has("page")).toBe(false);

        const removeSearch = new URL(
            buildProductListHref(activeFilters, { search: null, page: 1 }),
            "https://nova.test",
        );
        expect(removeSearch.searchParams.get("categoryId")).toBe(childCategory.id);
        expect(removeSearch.searchParams.get("sort")).toBe("price_desc");
        expect(removeSearch.searchParams.has("search")).toBe(false);

        const clearAll = new URL(
            buildProductListHref(activeFilters, {
                search: null,
                categoryId: null,
                page: 1,
            }),
            "https://nova.test",
        );
        expect([...clearAll.searchParams.entries()]).toEqual([["sort", "price_desc"]]);

        const applyNewSearch = new URL(
            buildProductListHref(activeFilters, { search: "samsung", page: 1 }),
            "https://nova.test",
        );
        expect(applyNewSearch.searchParams.get("search")).toBe("samsung");
        expect(applyNewSearch.searchParams.get("categoryId")).toBe(childCategory.id);
        expect(applyNewSearch.searchParams.get("sort")).toBe("price_desc");
        expect(applyNewSearch.searchParams.has("page")).toBe(false);
    });

    it("renders a single search submit action and leaves Enter as the native form submission", () => {
        const markup = renderWithQueryProvider(
            <ProductsView
                products={[product]}
                categories={[rootCategory, childCategory]}
                filters={activeFilters}
            />,
        );
        const searchForm = markup.match(/<form[^>]*action="\/products"[^>]*>([\s\S]*?)<\/form>/)?.[1];

        expect(searchForm).toContain("name=\"search\"");
        expect(searchForm).toContain("type=\"submit\"");
        expect((searchForm?.match(/<button/g) ?? []).length).toBe(1);
        expect(searchForm).toContain("جست‌وجو");
        expect(markup).not.toContain("اعمال");
        expect(searchForm).not.toContain("name=\"page\"");
    });

    it("parses only the backend-supported product sort values", () => {
        expect(parseProductSort("price_asc")).toBe("price_asc");
        expect(parseProductSort("price_desc")).toBe("price_desc");
        expect(parseProductSort("popular")).toBe("newest");
        expect(parseProductSort(undefined)).toBe("newest");
    });

    it("renders a sticky desktop category sidebar and an accessible mobile drawer", () => {
        const markup = renderWithQueryProvider(
            <ProductFilterSidebar
                categories={[rootCategory, childCategory]}
                filters={activeFilters}
            />,
        );

        expect(markup).toContain("sticky top-32");
        expect(markup).toContain("aria-haspopup=\"dialog\"");
        expect(markup).toContain("aria-controls=\"product-filter-dialog\"");
        expect(markup).toContain("id=\"product-filter-dialog\"");
        expect(markup).toContain("لوازم آشپزخانه");
        expect(markup).toContain("aria-current=\"true\"");
        expect(markup).toContain("پاک‌کردن همهٔ فیلترها");
        expect(markup).not.toContain("محدودهٔ قیمت");
        expect(markup).not.toContain("فقط کالاهای موجود");
    });

    it("shows removable active filter chips while retaining the other filter", () => {
        const markup = renderWithQueryProvider(
            <ProductsView
                products={[product]}
                meta={{ page: 3, limit: 20, total: 1, totalPages: 1 }}
                categories={[rootCategory, childCategory]}
                filters={activeFilters}
            />,
        );

        expect(markup).toContain("aria-label=\"فیلترهای فعال\"");
        expect(markup).toContain("جست‌وجو: کتری");
        expect(markup).toContain("دسته: لوازم آشپزخانه");
        expect(markup).toContain("پاک‌کردن همهٔ فیلترها");
        expect(markup).toContain("href=\"/products?search=%DA%A9%D8%AA%D8%B1%DB%8C&amp;sort=price_desc\"");
        expect(markup).toContain("href=\"/products?categoryId=");
    });

    it("presents only available product details and gracefully handles missing description", () => {
        const detail = renderWithQueryProvider(
            <ProductDetail product={product} category={childCategory} relatedProducts={[]} />,
        );
        expect(detail).toContain("کتری برقی دماوند");
        expect(detail).toContain("توضیحات محصول");
        expect(detail).toContain("کتری برقی استیل با خاموشی خودکار");
        expect(detail).toContain("کد محصول");
        expect(detail).toContain("kettle-damavand");
        expect(detail).toContain("لوازم آشپزخانه");
        expect(detail).toContain(`/products?categoryId=${childCategory.id}`);
        expect(detail).toContain("۲٬۴۹۰٬۰۰۰");
        expect(detail).toContain("۹ عدد");
        expect(detail).toContain("تصویر محصول در دسترس نیست");
        for (const unsupported of ["امتیاز", "تخفیف", "برند", "دیدگاه کاربران"]) {
            expect(detail).not.toContain(unsupported);
        }

        const withoutDescription = renderWithQueryProvider(
            <ProductDetail product={{ ...product, description: null }} relatedProducts={[]} />,
        );
        expect(withoutDescription).toContain("توضیحی برای این محصول ثبت نشده است");
    });
});
