import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiSchemas } from "@/lib/api/types";

const favoriteHook = vi.hoisted(() => ({ useFavorites: vi.fn() }));

vi.mock("@/features/account/hooks/use-favorites", () => ({
    useFavorites: favoriteHook.useFavorites,
}));
vi.mock("@/components/layout/theme-toggle", () => ({
    ThemeToggle: () => <button type="button" aria-label="تغییر پوسته">پوسته</button>,
}));
vi.mock("next/navigation", async importOriginal => {
    const actual = await importOriginal<typeof import("next/navigation")>();
    return { ...actual, usePathname: () => "/account/addresses" };
});

import { QueryProvider } from "@/components/providers/query-provider";
import { AccountTopbar } from "@/features/account/components/account-topbar";
import { AddressesView } from "@/features/account/components/addresses/addresses-view";
import { AddressFormDialog } from "@/features/account/components/addresses/address-form-dialog";
import { WishlistView } from "@/features/account/components/wishlist/wishlist-view";

type Product = ApiSchemas["Product"];
type Favorite = ApiSchemas["Favorite"];

const product: Product = {
    id: "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    name: "محصول واقعی نمونهٔ تست",
    slug: "account-ux-product",
    description: null,
    price: "1250000.00",
    stock: 3,
    status: "PUBLISHED",
    isActive: true,
    categoryId: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    images: [],
    createdAt: "2026-12-16T10:00:00.000Z",
    updatedAt: "2026-12-16T10:00:00.000Z",
};

function favorite(index: number, changes: Partial<Product> = {}): Favorite {
    const currentProduct = { ...product, ...changes };
    return {
        id: `favorite-${index}`,
        userId: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
        productId: currentProduct.id,
        createdAt: "2026-12-16T10:00:00.000Z",
        product: currentProduct,
    };
}

function renderWithQueryProvider(element: React.ReactNode) {
    return renderToStaticMarkup(<QueryProvider>{element}</QueryProvider>);
}

describe("customer account UX", () => {
    beforeEach(() => favoriteHook.useFavorites.mockReset());

    it("keeps the address form accessible with optional title, required recipient, editable fields, and optional map", () => {
        const markup = renderWithQueryProvider(<AddressesView formOnly />);

        expect(markup).toContain('placeholder="مثلاً خانه یا محل کار"');
        expect(markup).toContain('aria-label="عنوان نشانی (اختیاری)"');
        expect(markup).toContain('aria-label="نام و نام خانوادگی گیرنده"');
        expect(markup).toContain('placeholder="نام و نام خانوادگی گیرنده"');
        expect(markup).toContain('placeholder="09xxxxxxxxx"');
        expect(markup).toMatch(/id="address-title"[^>]*>/);
        expect(markup).not.toMatch(/id="address-title"[^>]*required/);
        expect(markup).toMatch(/id="address-receiverName"[^>]*required/);
        expect(markup).toContain("نقشهٔ انتخاب موقعیت نشانی");
        expect(markup).toContain("نشانی نوشتاری همچنان امکان‌پذیر است");
        expect(markup).toContain("عنوان دلخواه است؛ نام گیرنده");
    });

    it("provides an accessible native address dialog with a mobile full-screen surface", () => {
        const markup = renderToStaticMarkup(<AddressFormDialog open={false} onClose={() => undefined}><p>نشانی جدید</p></AddressFormDialog>);
        expect(markup).toContain("<dialog");
        expect(markup).toContain('aria-labelledby="customer-address-dialog-title"');
        expect(markup).toContain('aria-label="بستن پنجرهٔ نشانی"');
        expect(markup).toContain("h-dvh max-h-dvh w-full max-w-none");
        expect(markup).toContain("sm:max-w-3xl");
    });

    it("provides an obvious storefront return link on account navigation", () => {
        const markup = renderWithQueryProvider(<AccountTopbar onMenuClick={() => undefined} />);

        expect(markup).toContain('href="/"');
        expect(markup).toContain('aria-label="بازگشت به فروشگاه"');
        expect(markup).toContain("فروشگاه");
    });

    it("shows the API-backed empty wishlist state", () => {
        favoriteHook.useFavorites.mockReturnValue({ isPending: false, isError: false, data: [] });
        const markup = renderWithQueryProvider(<WishlistView />);

        expect(markup).toContain("فهرست علاقه‌مندی‌ها خالی است");
        expect(markup).toContain('href="/products"');
        expect(markup).not.toContain("<table");
    });

    it("renders a compact single-item table and mobile row with safe image fallback", () => {
        favoriteHook.useFavorites.mockReturnValue({ isPending: false, isError: false, data: [favorite(1)] });
        const markup = renderWithQueryProvider(<WishlistView />);

        expect(markup).toContain("<table");
        expect(markup).toContain("تصویر");
        expect(markup).toContain("نام محصول");
        expect(markup).toContain("قیمت");
        expect(markup).toContain("وضعیت");
        expect(markup).toContain("عملیات");
        expect(markup).toContain("محصول واقعی نمونهٔ تست");
        expect(markup).toContain("تصویر محصول در دسترس نیست");
        expect(markup).toContain("افزودن به سبد");
        expect(markup).toContain("md:hidden");
        expect(markup).toContain("موجود");
        expect(markup).toContain('title="مشاهده" aria-label="مشاهده"');
        expect(markup).toContain("lucide-eye");
        expect(markup).toContain('href="/products/account-ux-product"');
        expect(markup).not.toContain(`href="/products/${product.id}"`);
    });

    it("shows availability and cart actions from real product fields for multiple items", () => {
        favoriteHook.useFavorites.mockReturnValue({
            isPending: false,
            isError: false,
            data: [
                favorite(1),
                favorite(2, { id: "d1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f5a", name: "محصول ناموجود", stock: 0 }),
            ],
        });
        const markup = renderWithQueryProvider(<WishlistView />);

        expect(markup).toContain("۲ محصول");
        expect(markup).toContain("موجود");
        expect(markup).toContain("ناموجود");
        expect(markup.match(/افزودن به سبد/g)).toHaveLength(1);
        expect(markup).toContain('aria-label="حذف محصول ناموجود از علاقه‌مندی‌ها"');
    });

    it("shows wishlist loading and API error states with retry affordance", () => {
        favoriteHook.useFavorites.mockReturnValue({ isPending: true, isError: false, data: undefined });
        expect(renderWithQueryProvider(<WishlistView />)).toContain("در حال دریافت فهرست علاقه‌مندی‌ها");

        favoriteHook.useFavorites.mockReturnValue({ isPending: false, isError: true, data: undefined, refetch: vi.fn() });
        const markup = renderWithQueryProvider(<WishlistView />);
        expect(markup).toContain("دریافت فهرست علاقه‌مندی‌ها ناموفق بود");
        expect(markup).toContain("تلاش دوباره");
    });
});
