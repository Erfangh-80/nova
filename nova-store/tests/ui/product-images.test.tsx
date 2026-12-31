// @vitest-environment happy-dom

import { act, type AnchorHTMLAttributes } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiSchemas } from "@/lib/api/types";

vi.mock("next/link", () => ({ default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a> }));
import { ProductCard } from "@/features/products/components/product-card";
import { QueryProvider } from "@/components/providers/query-provider";
import { ProductImageGallery } from "@/features/products/components/product-image-gallery";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const product: ApiSchemas["Product"] = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    name: "دوربین واقعی",
    slug: "real-camera",
    description: null,
    price: "1250",
    stock: 2,
    status: "PUBLISHED",
    isActive: true,
    categoryId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    images: [
        { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", productId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", url: "/media/products/cccccccc-cccc-4ccc-8ccc-cccccccccccc", mimeType: "image/webp", width: 800, height: 600, altText: "نمای جلو", sortOrder: 0, isPrimary: true, createdAt: "2026-01-01T00:00:00.000Z" },
        { id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", productId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", url: "/media/products/dddddddd-dddd-4ddd-8ddd-dddddddddddd", mimeType: "image/webp", width: 600, height: 800, altText: "نمای کناری", sortOrder: 1, isPrimary: false, createdAt: "2026-01-02T00:00:00.000Z" },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
};
let root: Root | undefined;
let host: HTMLDivElement | undefined;

describe("storefront product image rendering", () => {
    it("renders the primary server image in product cards with descriptive alt text", () => {
        const markup = renderToStaticMarkup(<QueryProvider><ProductCard product={product} /></QueryProvider>);
        expect(markup).toContain("نمای جلو");
        expect(markup).toContain('href="/products/real-camera"');
        expect(markup).not.toContain(`href="/products/${product.id}"`);
        expect(markup).toContain('src="/api/media/products/cccccccc-cccc-4ccc-8ccc-cccccccccccc"');
        expect(markup).not.toContain("/_next/image");
        expect(markup).not.toContain("تصویر این محصول در فروشگاه موجود نیست");
    });

    it("lets shoppers select another image in the product detail gallery", async () => {
        host = document.createElement("div");
        document.body.append(host);
        root = createRoot(host);
        await act(async () => root!.render(<ProductImageGallery product={product} />));
        expect(host!.querySelector("img")?.getAttribute("alt")).toBe("نمای جلو");
        const thumbnail = host!.querySelector<HTMLButtonElement>('button[aria-label="نمایش تصویر نمای کناری"]')!;
        await act(async () => thumbnail.dispatchEvent(new MouseEvent("click", { bubbles: true })));
        expect(host!.querySelector("img")?.getAttribute("alt")).toBe("نمای کناری");
        expect(thumbnail.getAttribute("aria-pressed")).toBe("true");
    });

    it("does not create a detail link when a product has no valid slug", () => {
        const markup = renderToStaticMarkup(<QueryProvider><ProductCard product={{ ...product, slug: "invalid slug" }} /></QueryProvider>);
        expect(markup).not.toContain('href="/products/');
        expect(markup).toContain(product.name);
    });

    it("uses the existing accessible fallback only when no product image exists", () => {
        const markup = renderToStaticMarkup(<QueryProvider><ProductCard product={{ ...product, images: [] }} /></QueryProvider>);
        expect(markup).toContain("تصویر این محصول در فروشگاه موجود نیست");
        expect(markup).not.toContain("/api/media/products/");
    });
});

afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove(); root = undefined; host = undefined;
});
