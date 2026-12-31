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
    compareProductPrices,
    formatIntegerToman,
    getProductPriceBounds,
    normalizePriceInput,
    parseProductPrice,
    parseProductSort,
    toIntegerToman,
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
    categoryIds: [childCategory.id, rootCategory.id],
    minPrice: "100000",
    maxPrice: "500000",
    sort: "price_desc",
    page: 3,
};

function renderWithQueryProvider(element: ReactNode) {
    return renderToStaticMarkup(<QueryProvider>{element}</QueryProvider>);
}

describe("product browsing filters and detail presentation", () => {
    it("preserves repeated categories, price range, search, sort, and resets pagination on every filter change", () => {
        const removeOneCategory = new URL(
            buildProductListHref(activeFilters, { categoryIds: [rootCategory.id], page: 1 }),
            "https://nova.test",
        );
        expect(removeOneCategory.searchParams.getAll("categoryIds")).toEqual([rootCategory.id]);
        expect(removeOneCategory.searchParams.get("minPrice")).toBe("100000");
        expect(removeOneCategory.searchParams.get("maxPrice")).toBe("500000");
        expect(removeOneCategory.searchParams.get("search")).toBe("کتری");
        expect(removeOneCategory.searchParams.get("sort")).toBe("price_desc");
        expect(removeOneCategory.searchParams.has("page")).toBe(false);

        const removeSearch = new URL(
            buildProductListHref(activeFilters, { search: null, page: 1 }),
            "https://nova.test",
        );
        expect(removeSearch.searchParams.getAll("categoryIds")).toEqual([childCategory.id, rootCategory.id]);
        expect(removeSearch.searchParams.get("minPrice")).toBe("100000");
        expect(removeSearch.searchParams.has("search")).toBe(false);

        const clearPrice = new URL(
            buildProductListHref(activeFilters, { minPrice: null, maxPrice: null, page: 1 }),
            "https://nova.test",
        );
        expect(clearPrice.searchParams.has("minPrice")).toBe(false);
        expect(clearPrice.searchParams.has("maxPrice")).toBe(false);
        expect(clearPrice.searchParams.getAll("categoryIds")).toHaveLength(2);

        const clearAll = new URL(
            buildProductListHref(activeFilters, {
                search: null,
                categoryIds: null,
                minPrice: null,
                maxPrice: null,
                sort: "newest",
                page: 1,
            }),
            "https://nova.test",
        );
        expect([...clearAll.searchParams.entries()]).toEqual([]);

        const applyThreeCategories = new URL(
            buildProductListHref(activeFilters, { categoryIds: [childCategory.id, rootCategory.id, "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"], page: 1 }),
            "https://nova.test",
        );
        expect(applyThreeCategories.searchParams.getAll("categoryIds")).toHaveLength(3);
        expect(applyThreeCategories.searchParams.get("minPrice")).toBe("100000");

        const applyNewSearch = new URL(
            buildProductListHref(activeFilters, { search: "samsung", page: 1 }),
            "https://nova.test",
        );
        expect(applyNewSearch.searchParams.get("search")).toBe("samsung");
        expect(applyNewSearch.searchParams.getAll("categoryIds")).toEqual([childCategory.id, rootCategory.id]);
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
        const searchForm = markup.match(/<form[^>]*>([\s\S]*?)<\/form>/)?.[1];

        expect(searchForm).toContain("name=\"search\"");
        expect(searchForm).toContain("type=\"submit\"");
        expect(searchForm).toContain("aria-label=\"جست‌وجو\"");
        expect(searchForm).toContain("lucide-search");
        expect((searchForm?.match(/<button/g) ?? []).length).toBe(1);
        expect(searchForm).not.toContain(">جست‌وجو</button>");
        expect(searchForm).not.toContain("name=\"page\"");
    });

    it("parses only the backend-supported product sort values", () => {
        expect(parseProductSort("price_asc")).toBe("price_asc");
        expect(parseProductSort("price_desc")).toBe("price_desc");
        expect(parseProductSort("popular")).toBe("newest");
        expect(parseProductSort(undefined)).toBe("newest");
    });

    it("normalizes Persian prices and rounds API decimals to whole Toman without floating-point output", () => {
        expect(normalizePriceInput("۱۲۳٬۴۵۶٫۷۵")).toBe("123456.75");
        expect(parseProductPrice("۱۲۳٬۴۵۶٫۷۵")).toBe("123456.75");
        expect(parseProductPrice("12.345")).toBeUndefined();
        expect(compareProductPrices("100.09", "100.10")).toBe(-1);
        expect(compareProductPrices("100.10", "100.10")).toBe(0);
        expect(compareProductPrices("900719925474.00", "900719925473.99")).toBe(1);
        expect(toIntegerToman("2053970.59")).toBe("2053971");
        expect(toIntegerToman("2053970.49")).toBe("2053970");
        expect(toIntegerToman("100.99", "floor")).toBe("100");
        expect(toIntegerToman("100.01", "ceil")).toBe("101");
        expect(formatIntegerToman("2053971")).toBe("۲٬۰۵۳٬۹۷۱");
        expect(getProductPriceBounds(["100000", "250000", "125000"])).toEqual({ min: "100000", max: "250000" });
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
        expect(markup).toContain("type=\"checkbox\"");
        expect(markup).toContain("checked=\"\"");
        expect(markup).toContain("nova-category-scroll");
        expect(markup).toContain("aria-controls=\"category-filter-panel-desktop\"");
        expect(markup).not.toContain("pr-6");
        expect(markup).toContain("پاک‌کردن همهٔ فیلترها");
        expect(markup).toContain("محدوده قیمت");
        expect(markup).toContain("حداقل قیمت به تومان");
        expect(markup).toContain("value=\"۱۰۰٬۰۰۰\"");
        expect(markup).toContain("type=\"range\"");
        expect(markup).toContain("aria-disabled=\"true\"");
        expect(markup).toContain("disabled=\"\"");
        expect(markup).toContain("type=\"checkbox\"");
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
        expect(markup).toContain("دسته: خانه و آشپزخانه");
        expect(markup).toContain("قیمت: ۱۰۰٬۰۰۰ تا ۵۰۰٬۰۰۰ تومان");
        expect(markup).toContain("مرتب‌سازی محصولات");
        expect(markup).toContain("جدیدترین");
        expect(markup).toContain("ارزان‌ترین");
        expect(markup).toContain("گران‌ترین");
        expect(markup).toContain("aria-pressed=\"true\"");
        expect(markup).toContain("پاک‌کردن همهٔ فیلترها");
        expect(markup).toContain("href=\"/products?categoryIds=");
        expect(markup).toContain("minPrice=100000");
        expect(markup).toContain("maxPrice=500000");
    });

    it("shows applied decimal API prices as integer Persian Toman values in chips and inputs", () => {
        const markup = renderWithQueryProvider(
            <ProductsView
                products={[product]}
                categories={[rootCategory, childCategory]}
                filters={{
                    ...activeFilters,
                    minPrice: "2053970.59",
                    maxPrice: "54921459.78",
                }}
            />,
        );
        expect(markup).toContain("قیمت: ۲٬۰۵۳٬۹۷۱ تا ۵۴٬۹۲۱٬۴۶۰ تومان");
        expect(markup).toContain("value=\"۲٬۰۵۳٬۹۷۱\"");
        expect(markup).toContain("value=\"۵۴٬۹۲۱٬۴۶۰\"");
        expect(markup).not.toContain("۲٬۰۵۳٬۹۷۰٫۵۹");
        expect(markup).not.toContain("۵۴٬۹۲۱٬۴۵۹٫۷۸");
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
