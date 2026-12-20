import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/(store)/page";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { QueryProvider } from "@/components/providers/query-provider";

const SUPPORTED_PATH_PREFIXES = [
    "/products",
    "/search",
    "/cart",
    "/login",
    "/register",
    "/account",
];

function collectHrefs(markup: string): string[] {
    return [...markup.matchAll(/href="([^"]+)"/g)].map((match) => match[1]!);
}

function isSupportedHref(href: string): boolean {
    if (href === "/") {
        return true;
    }

    return SUPPORTED_PATH_PREFIXES.some(
        (prefix) => href === prefix || href.startsWith(`${prefix}?`) || href.startsWith(`${prefix}/`),
    );
}

describe("adapted store homepage and navigation", () => {
    const home = renderToStaticMarkup(<HomePage />);
    const header = renderToStaticMarkup(
        <QueryProvider>
            <SiteHeader />
        </QueryProvider>,
    );
    const footer = renderToStaticMarkup(<SiteFooter />);

    it("renders the retained homepage sections", () => {
        expect(home).toContain("خرید ساده و مطمئن از NOVA");
        expect(home).toContain("دسته‌بندی‌های فروشگاه");
        expect(home).toContain("جدیدترین محصولات");
        expect(home).toContain("مشاهده همه محصولات");
    });

    it("removes unsupported marketplace, discount, brand, and store content", () => {
        for (const removed of [
            "فروشگاه‌های برتر",
            "برندهای برتر",
            "پیشنهادهای تخفیف‌دار",
            "تا ۳۰٪ تخفیف",
            "تخفیف ویژه کفش",
            "XIA",
            "فروشنده:",
            "فروش در NOVA",
            "discount=true",
            "sort=popular",
            "/stores",
            "/brands",
            "/seller",
        ]) {
            expect(home).not.toContain(removed);
        }
    });

    it("uses supported product sorts and valid product links", () => {
        expect(home).toContain("href=\"/products?sort=newest\"");
        expect(home).toContain("href=\"/products?sort=price_asc\"");
        expect(home).not.toContain("sort=price-desc");
        expect(home).toContain("href=\"/products/nova-pro\"");
        expect(home).toContain("href=\"/products/nova-headphones\"");
        expect(home).toContain("href=\"/products/novabook-air\"");
        expect(home).not.toContain("href=\"/products/phone-pro\"");
    });

    it("uses the backend search parameter and supported header links", () => {
        expect(header).toContain("name=\"search\"");
        expect(header).not.toContain("name=\"q\"");
        expect(header).toContain("action=\"/products\"");
        expect(header).toContain("href=\"/account/wishlist\"");
        expect(header).toContain("href=\"/login\"");
        expect(header).not.toContain("href=\"/wishlist\"");
        expect(header).not.toContain("href=\"/categories\"");
        expect(header).not.toContain("href=\"/guide\"");
        expect(header).not.toContain("discount=true");
        expect(header).not.toContain("ارسال رایگان");
    });

    it("removes dead links and fake contact/newsletter data from the footer", () => {
        for (const removed of [
            "/seller",
            "/stores",
            "/brands",
            "/newsletter",
            "/help/",
            "/terms",
            "/privacy",
            "/contact",
            "/download",
            "/trust",
            "erfan@gmail.com",
            "۰۲۱-۱۲۳۴۵۶۷۸",
        ]) {
            expect(footer).not.toContain(removed);
        }

        expect(footer).toContain("href=\"/products?sort=newest\"");
        expect(footer).toContain("href=\"/account/orders\"");
    });

    it("sends every header and footer link to an existing supported route", () => {
        const hrefs = [...collectHrefs(header), ...collectHrefs(footer)];

        expect(hrefs.length).toBeGreaterThan(0);

        for (const href of hrefs) {
            if (href.startsWith("http")) {
                continue;
            }

            expect(isSupportedHref(href), `unsupported link: ${href}`).toBe(true);
        }
    });

    it("keeps the existing responsive structure", () => {
        expect(header).toContain("md:hidden");
        expect(header).toContain("lg:inline-flex");
        expect(home).toContain("md:grid-cols-2");
        expect(home).toContain("lg:w-1/4");
        expect(footer).toContain("sm:grid-cols-3");
    });
});
