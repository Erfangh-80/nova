import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ApiSchemas } from "@/lib/api/types";

const catalogMocks = vi.hoisted(() => ({
    getPublicCategories: vi.fn(),
    getHomepageProducts: vi.fn(),
}));

vi.mock("@/lib/api/server/catalog", () => ({
    getPublicCategories: catalogMocks.getPublicCategories,
    getHomepageProducts: catalogMocks.getHomepageProducts,
}));

import HomePage from "@/app/(store)/page";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { QueryProvider } from "@/components/providers/query-provider";

type Category = ApiSchemas["Category"];
type Product = ApiSchemas["Product"];

const category: Category = {
    id: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    name: "دستهٔ واقعی",
    slug: "real-category",
    description: null,
    parentId: null,
    createdAt: "2026-12-16T10:00:00.000Z",
    updatedAt: "2026-12-16T10:00:00.000Z",
};

const product: Product = {
    id: "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    name: "محصول جدید واقعی",
    slug: "real-new-product",
    description: "توضیح محصول واقعی",
    price: "1250000.25",
    stock: 4,
    status: "PUBLISHED",
    isActive: true,
    categoryId: category.id,
    createdAt: "2026-12-16T10:00:00.000Z",
    updatedAt: "2026-12-16T10:00:00.000Z",
};
const affordableProduct: Product = {
    ...product,
    id: "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f5a",
    name: "محصول با قیمت کمتر",
    slug: "lower-priced-product",
    price: "350000",
};
const moreProduct: Product = {
    ...product,
    id: "e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b",
    name: "محصول صفحهٔ بعد",
    slug: "next-page-product",
    price: "2250000",
};

function setupApi({
    categories = [category],
    newest = [product],
    affordable = [affordableProduct],
    more = [moreProduct],
    failCategories = false,
    failProducts = false,
} : {
    categories?: Category[];
    newest?: Product[];
    affordable?: Product[];
    more?: Product[];
    failCategories?: boolean;
    failProducts?: boolean;
} = {}) {
    catalogMocks.getPublicCategories.mockImplementation(async () => {
        if (failCategories) throw new Error("API unavailable");
        return { data: categories, meta: { page: 1, limit: 100, total: categories.length, totalPages: 1 } };
    });
    catalogMocks.getHomepageProducts.mockImplementation(async (query: { page: number; sort: string }) => {
        if (failProducts) throw new Error("API unavailable");
        const data = query.page === 2 ? more : query.sort === "price_asc" ? affordable : newest;
        return { data, meta: { page: query.page, limit: 12, total: data.length, totalPages: data.length ? 2 : 0 } };
    });
}

function collectHrefs(markup: string): string[] {
    return [...markup.matchAll(/href="([^"]+)"/g)].map((match) => match[1]!);
}

const supportedPrefixes = ["/products", "/search", "/cart", "/login", "/register", "/account"];
function isSupportedHref(href: string): boolean {
    return href === "/" || href.startsWith("#") || supportedPrefixes.some((prefix) =>
        href === prefix || href.startsWith(`${prefix}?`) || href.startsWith(`${prefix}/`),
    );
}

describe("redesigned homepage, navigation, and footer", () => {
    it("loads real root categories and three distinct API-backed product collections", async () => {
        setupApi();
        const home = renderToStaticMarkup(await HomePage());

        expect(catalogMocks.getPublicCategories).toHaveBeenCalledWith({
            page: 1,
            limit: 100,
            sort: "name_asc",
            parentId: "null",
        });
        expect(catalogMocks.getHomepageProducts).toHaveBeenCalledTimes(3);
        expect(catalogMocks.getHomepageProducts).toHaveBeenCalledWith({ page: 1, limit: 12, sort: "newest" });
        expect(catalogMocks.getHomepageProducts).toHaveBeenCalledWith({ page: 1, limit: 12, sort: "price_asc" });
        expect(catalogMocks.getHomepageProducts).toHaveBeenCalledWith({ page: 2, limit: 12, sort: "newest" });
        expect(home).toContain("دستهٔ واقعی");
        expect(home).toContain("محصول جدید واقعی");
        expect(home).toContain("محصول با قیمت کمتر");
        expect(home).toContain("محصول صفحهٔ بعد");
        expect(home).toContain("جدیدترین محصولات");
        expect(home).toContain("شروع از قیمت‌های پایین‌تر");
        expect(home).toContain("محصولات بیشتر در کاتالوگ");
        expect((home.match(/aria-roledescription="carousel"/g) ?? []).length).toBe(3);
        expect(home).toContain("۱٬۲۵۰٬۰۰۰٫۲۵");
        expect(home).toContain(`/products/${product.id}`);
        expect(home).toContain(`/products?categoryId=${category.id}`);
        expect(home).not.toContain("پرفروش‌ترین");
        expect(home).not.toContain("٪ تخفیف");
        expect(home).not.toContain("امتیاز");
    });

    it("avoids repeating products between collections and omits the additional slider if the API has no next page", async () => {
        setupApi({
            newest: [product, affordableProduct],
            affordable: [product, affordableProduct, moreProduct],
            more: [],
        });
        const home = renderToStaticMarkup(await HomePage());

        expect(home).toContain("محصول جدید واقعی");
        expect(home).toContain("محصول با قیمت کمتر");
        expect(home).not.toContain("محصولات بیشتر در کاتالوگ");
        expect((home.match(/data-product-slide="true"/g) ?? []).length).toBe(3);
    });

    it("does not invent category or product content when the public API returns empty collections", async () => {
        setupApi({ categories: [], newest: [], affordable: [], more: [] });
        const home = renderToStaticMarkup(await HomePage());

        expect(home).toContain("هنوز دسته‌بندی‌ای برای نمایش وجود ندارد");
        expect(home).toContain("محصولی برای نمایش در این بخش پیدا نشد");
        expect(home).not.toContain("گوشی موبایل NOVA Pro");
        expect(home).not.toContain("۵۰٪ تخفیف");
        expect(home).not.toContain("پرفروش‌ترین");
    });

    it("shows independent API error states for categories and product collections", async () => {
        setupApi({ failCategories: true, failProducts: true });
        const home = renderToStaticMarkup(await HomePage());

        expect(home).toContain("دریافت دسته‌بندی‌ها در حال حاضر ممکن نیست");
        expect(home).toContain("دریافت محصولات در حال حاضر ممکن نیست");
    });

    it("uses a responsive editorial hero and factual catalog banner without fabricated campaign claims", async () => {
        setupApi();
        const home = renderToStaticMarkup(await HomePage());
        expect(home).toContain("انتخاب محصولات");
        expect(home).toContain("Cinematic-Smartphone.png");
        expect(home).toContain("جست‌وجو را از دستهٔ موردنیازتان شروع کنید");
        expect(home).toContain("/products");
        expect(home).not.toContain("تخفیف");
        expect(home).not.toContain("ارسال رایگان");
    });

    it("renders responsive RTL header links, API-backed categories, and accessible search and cart actions", async () => {
        setupApi();
        const headerElement = await SiteHeader();
        const header = renderToStaticMarkup(
            <QueryProvider>{headerElement}</QueryProvider>,
        );

        expect(header).toContain("فروشگاه آنلاین NOVA");
        expect(header).toContain("action=\"/products\"");
        expect(header).toContain("method=\"get\"");
        expect(header).toContain("name=\"search\"");
        expect(header).toContain("دستهٔ واقعی");
        expect(header).toContain(`href="/products?categoryId=${category.id}"`);
        expect(header).toContain("ناوبری فروشگاه");
        expect(header).toContain("aria-label=\"سبد خرید\"");
        expect(header).toContain("aria-label=\"ورود / ثبت‌نام\"");
        expect(header).not.toContain("text-blue-");
        expect(header.toLowerCase()).not.toContain(["sh", "adow"].join(""));
    });

    it("keeps footer navigation within implemented routes and makes no unsupported service claims", () => {
        const footer = renderToStaticMarkup(<SiteFooter />);
        const hrefs = collectHrefs(footer);
        expect(hrefs.length).toBeGreaterThan(0);
        for (const href of hrefs) {
            expect(isSupportedHref(href), `unsupported link: ${href}`).toBe(true);
        }
        expect(footer).not.toContain("/checkout");
        expect(footer).not.toContain("text-blue-");
        expect(footer).not.toContain(["sh", "adow"].join(""));
        expect(footer).toContain("حساب کاربری");
        expect(footer).not.toContain("ارسال رایگان");
        expect(footer).not.toContain("پرداخت امن");
        expect(footer).not.toContain("ضمانت اصالت");
    });
});
