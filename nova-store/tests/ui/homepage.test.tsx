import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({
    getNovaApiClient: vi.fn(),
}));

vi.mock("@/lib/api/server/client", () => ({
    getNovaApiClient: apiMocks.getNovaApiClient,
}));

import HomePage from "@/app/(store)/page";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { QueryProvider } from "@/components/providers/query-provider";

const category = {
    id: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    name: "دستهٔ واقعی",
    slug: "real-category",
    description: null,
    parentId: null,
    createdAt: "2026-12-16T10:00:00.000Z",
    updatedAt: "2026-12-16T10:00:00.000Z",
};

const product = {
    id: "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    name: "محصول واقعی",
    slug: "real-product",
    description: "توضیح محصول واقعی",
    price: "1250000.25",
    stock: 4,
    status: "PUBLISHED",
    isActive: true,
    categoryId: category.id,
    createdAt: "2026-12-16T10:00:00.000Z",
    updatedAt: "2026-12-16T10:00:00.000Z",
};

function setupApi({ categories = [category], products = [product], failCategories = false, failProducts = false } = {}) {
    const get = vi.fn(async (path: string) => {
        if (path === "/categories") {
            if (failCategories) throw new Error("API unavailable");
            return { data: { data: categories, meta: { page: 1, limit: 100, total: categories.length, totalPages: 1 } } };
        }
        if (path === "/products") {
            if (failProducts) throw new Error("API unavailable");
            return { data: { data: products, meta: { page: 1, limit: 8, total: products.length, totalPages: 1 } } };
        }
        throw new Error(`Unexpected endpoint ${path}`);
    });
    apiMocks.getNovaApiClient.mockReturnValue({ get });
    return get;
}

function collectHrefs(markup: string): string[] {
    return [...markup.matchAll(/href="([^"]+)"/g)].map((match) => match[1]!);
}

const supportedPrefixes = ["/products", "/search", "/cart", "/login", "/register", "/account"];
function isSupportedHref(href: string): boolean {
    return href === "/" || supportedPrefixes.some((prefix) =>
        href === prefix || href.startsWith(`${prefix}?`) || href.startsWith(`${prefix}/`),
    );
}

describe("homepage API integration and navigation", () => {
    it("loads real category and newest product pages from the public API", async () => {
        const get = setupApi();
        const home = renderToStaticMarkup(await HomePage());

        expect(get).toHaveBeenCalledWith("/categories", {
            query: { page: 1, limit: 100, sort: "newest" },
            next: { revalidate: 60 },
        });
        expect(get).toHaveBeenCalledWith("/products", {
            query: { page: 1, limit: 8, sort: "newest" },
            next: { revalidate: 60 },
        });
        expect(home).toContain("دستهٔ واقعی");
        expect(home).toContain("محصول واقعی");
        expect(home.indexOf("جدیدترین محصولات")).toBeLessThan(
            home.indexOf("پیشنهادهای فروشگاه NOVA"),
        );
        expect(home).toContain("۱٬۲۵۰٬۰۰۰٫۲۵");
        expect(home).toContain(`/products/${product.id}`);
        expect(home).toContain(`/products?categoryId=${category.id}`);
        expect(home).not.toContain("NOVA Pro");
        expect(home).not.toContain("٪ تخفیف");
        expect(home).not.toContain("امتیاز");
    });

    it("requests each supported homepage sort from the backend and marks it active in place", async () => {
        for (const [sort, title] of [
            ["newest", "جدیدترین محصولات"],
            ["price_asc", "محصولات ارزان‌تر"],
            ["price_desc", "محصولات گران‌تر"],
        ] as const) {
            const get = setupApi();
            const home = renderToStaticMarkup(
                await HomePage({ searchParams: Promise.resolve({ homeSort: sort }) }),
            );

            expect(get).toHaveBeenCalledWith("/products", {
                query: { page: 1, limit: 8, sort },
                next: { revalidate: 60 },
            });
            expect(home).toContain(title);
            expect(home).toContain(`aria-current=\"page\" class=\"rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition border-primary bg-primary text-primary-foreground\" href=\"/?homeSort=${sort}\"`);
            expect(home).toContain(`href=\"/products?sort=${sort}\"`);
        }
    });

    it("does not invent category or product content for empty API responses", async () => {
        setupApi({ categories: [], products: [] });
        const home = renderToStaticMarkup(await HomePage());

        expect(home).toContain("هنوز دسته‌بندی‌ای برای نمایش وجود ندارد");
        expect(home).toContain("محصولی برای نمایش وجود ندارد");
        expect(home).not.toContain("عینک");
        expect(home).not.toContain("گوشی موبایل NOVA Pro");
    });

    it("shows independent API error states", async () => {
        setupApi({ failCategories: true, failProducts: true });
        const home = renderToStaticMarkup(await HomePage());

        expect(home).toContain("دریافت دسته‌بندی‌ها در حال حاضر ممکن نیست");
        expect(home).toContain("دریافت محصولات در حال حاضر ممکن نیست");
    });

    it("keeps the hero and ordinary navigation banners without false discount claims", async () => {
        setupApi();
        const home = renderToStaticMarkup(await HomePage());
        expect(home).toContain("خرید ساده و مطمئن از NOVA");
        expect(home).toContain("/products?sort=newest");
        expect(home).toContain("/products?sort=price_asc");
        expect(home).not.toContain("تخفیف");
    });

    it("uses the backend search parameter, real session navigation, and working mobile menu", () => {
        const header = renderToStaticMarkup(
            <QueryProvider><SiteHeader /></QueryProvider>,
        );
        expect(header).toContain("action=\"/products\"");
        expect(header).toContain("method=\"get\"");
        expect(header).toContain("name=\"search\"");
        expect(header).toContain("href=\"/login\"");
        expect(header).toContain("منوی موبایل");
        expect(header).toContain("border-t border-border bg-muted text-foreground");
        expect(header).not.toContain("aria-label=\"منوی اصلی\" class=\"bg-primary");
        expect(header.toLowerCase()).not.toContain(["sh", "adow", "-"].join(""));
        expect(header).not.toContain("name=\"q\"");
    });

    it("keeps footer links within implemented routes", () => {
        const footer = renderToStaticMarkup(<SiteFooter />);
        const hrefs = collectHrefs(footer);
        expect(hrefs.length).toBeGreaterThan(0);
        for (const href of hrefs) {
            expect(isSupportedHref(href), `unsupported link: ${href}`).toBe(true);
        }
        expect(footer).not.toContain("/checkout");
        expect(footer).not.toContain("text-blue-");
        expect(footer).not.toContain("mt-4 flex h-10 w-full items-center justify-center rounded-lg bg-primary");
        expect(footer).toContain("border-slate-600 px-3 text-xs font-bold text-slate-200");
    });
});
