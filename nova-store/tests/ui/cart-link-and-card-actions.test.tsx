// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiSchemas } from "@/lib/api/types";

const api = vi.hoisted(() => ({
    get: vi.fn<(path: string) => Promise<unknown>>(),
    post: vi.fn<(path: string, options: unknown) => Promise<unknown>>(),
    patch: vi.fn<(path: string, options: unknown) => Promise<unknown>>(),
    delete: vi.fn<(path: string) => Promise<unknown>>(),
}));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));

import { CartLink } from "@/components/layout/cart-link";
import { ProductCardCartActions } from "@/features/products/components/product-card-cart-actions";

const productId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
type Cart = ApiSchemas["Cart"];
const product: ApiSchemas["CartProduct"] = { id: productId, name: "محصول کارت", slug: "card-product", price: "1000", stock: 5, images: [] };

function cartWith(quantity: number): Cart {
    const items: ApiSchemas["CartItem"][] = quantity > 0 ? [{ id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", productId, quantity, unitPrice: "1000", lineTotal: `${quantity * 1000}.00`, product }] : [];
    return { id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", items, totalQuantity: quantity, totalPrice: `${quantity * 1000}.00` };
}

function requestQuantity(options: unknown): number {
    if (typeof options !== "object" || options === null || !("body" in options)) throw new Error("Expected request body");
    const body = options.body;
    if (typeof body !== "object" || body === null || !("quantity" in body) || typeof body.quantity !== "number") throw new Error("Expected numeric quantity");
    return body.quantity;
}

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let host: HTMLDivElement | undefined;
let root: Root | undefined;
let queryClient: QueryClient | undefined;
let currentCart: Cart;

async function settle() {
    await act(async () => new Promise(resolve => setTimeout(resolve, 15)));
}

async function waitForText(text: string) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
        if (host?.textContent?.includes(text)) return;
        await settle();
    }
    expect(host?.textContent).toContain(text);
}

async function mount() {
    host = document.createElement("div");
    host.dir = "rtl";
    document.body.append(host);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={queryClient!}>
        <CartLink />
        <ProductCardCartActions productId={productId} productSlug={product.slug} productName={product.name} stock={product.stock} isActive />
    </QueryClientProvider>));
    for (let attempt = 0; attempt < 30; attempt += 1) {
        const linkLabel = host.querySelector('a[href="/cart"]')?.getAttribute("aria-label");
        if (host.querySelector('button[aria-label="افزودن محصول کارت به سبد خرید"]') && linkLabel?.includes("۰ کالا")) return;
        await settle();
    }
    expect(host.querySelector('button[aria-label="افزودن محصول کارت به سبد خرید"]')).not.toBeNull();
    expect(host.querySelector('a[href="/cart"]')?.getAttribute("aria-label")).toContain("۰ کالا");
}

async function waitForCartLabel(label: string) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
        if (host?.querySelector('a[href="/cart"]')?.getAttribute("aria-label")?.includes(label)) return;
        await settle();
    }
    expect(host?.querySelector('a[href="/cart"]')?.getAttribute("aria-label")).toContain(label);
}

async function clickLabel(label: string) {
    const button = host?.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    expect(button).toBeDefined();
    await act(async () => {
        button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

beforeEach(() => {
    currentCart = cartWith(0);
    api.get.mockReset();
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
    api.get.mockImplementation(async path => {
        if (path === "/cart") return { data: { data: currentCart } };
        throw new Error(`Unexpected GET ${path}`);
    });
    api.post.mockImplementation(async (_path, options) => {
        currentCart = cartWith(requestQuantity(options));
        return { data: { data: currentCart } };
    });
});

afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    queryClient?.clear();
    host?.remove();
    root = undefined;
    queryClient = undefined;
    host = undefined;
});

describe("navbar cart badge and minimal product-card actions", () => {
    it("renders only icon actions on cards and updates the shared navbar badge after an API add", async () => {
        await mount();
        const cartLink = host?.querySelector<HTMLAnchorElement>('a[href="/cart"]');
        expect(cartLink?.getAttribute("aria-label")).toBe("سبد خرید، ۰ کالا");
        expect(cartLink?.querySelector("span")).toBeNull();

        const productLink = host?.querySelector<HTMLAnchorElement>(`a[href="/products/${product.slug}"]`);
        expect(productLink?.getAttribute("aria-label")).toBe("مشاهدهٔ محصول کارت");
        expect(productLink?.title).toBe("مشاهدهٔ محصول کارت");
        const actionRow = productLink?.parentElement;
        expect(actionRow?.className).toContain("justify-end");
        const actionChildren = actionRow ? [...actionRow.children] : [];
        expect(actionChildren.slice(0, 2).map(child => child.tagName)).toEqual(["A", "BUTTON"]);
        const plusButton = host?.querySelector<HTMLButtonElement>('button[aria-label="افزودن محصول کارت به سبد خرید"]');
        expect(plusButton).toBeDefined();
        expect(plusButton?.textContent).toBe("");
        expect(host?.querySelector('button[aria-label*="افزایش تعداد"]')).toBeNull();
        expect(host?.querySelector('button[aria-label*="کاهش تعداد"]')).toBeNull();

        await clickLabel("افزودن محصول کارت به سبد خرید");
        await waitForText("محصول کارت در سبد خرید است");
        expect(api.post).toHaveBeenCalledWith("/cart/items", { body: { productId, quantity: 1 } });
        await waitForCartLabel("۱ کالا");
        expect(host?.querySelector('a[href="/cart"]')?.textContent).toBe("۱");
    });

    it("keeps the live cart count synchronized when shared cache data changes", async () => {
        await mount();
        await act(async () => {
            queryClient?.setQueryData<Cart>(["cart"], cartWith(4));
        });
        await waitForCartLabel("۴ کالا");
        expect(host?.querySelector('a[href="/cart"]')?.textContent).toBe("۴");
    });
});
