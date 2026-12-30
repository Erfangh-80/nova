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
const navigation = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));
vi.mock("@/features/account/components/addresses/address-location-picker", () => ({ AddressLocationPicker: () => null }));
vi.mock("@/features/account/hooks/use-favorites", () => ({
    useFavorites: () => ({ data: [], isLoading: false, mutation: { isPending: false, isError: false }, toggle: vi.fn() }),
}));
vi.mock("@/features/products/components/persian-number-flow", async () => {
    const React = await vi.importActual<typeof import("react")>("react");
    return { PersianNumberFlow: ({ value }: { value: number }) => React.createElement("span", { "data-flow-value": value }, value.toLocaleString("fa-IR")) };
});

import { ProductCartControl } from "@/features/products/components/product-cart-control";
import { ProductActions } from "@/features/products/components/product-actions";
import { CartView } from "@/features/cart/components/cart-view";

const productId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const addressId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

type Cart = ApiSchemas["Cart"];
let currentCart: Cart;
const product: ApiSchemas["CartProduct"] = { id: productId, name: "محصول کنترل تعداد", slug: "quantity-product", price: "1000", stock: 2, images: [] };
const detailProduct: ApiSchemas["Product"] = {
    ...product,
    status: "PUBLISHED",
    isActive: true,
    categoryId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
    description: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
};

function cartWith(quantity: number): Cart {
    const items: ApiSchemas["CartItem"][] = quantity > 0 ? [{ id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", productId, quantity, unitPrice: "1000", lineTotal: `${quantity * 1000}.00`, product }] : [];
    return { id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", items, totalQuantity: quantity, totalPrice: `${quantity * 1000}.00` };
}

function requestQuantity(options: unknown): number {
    if (typeof options !== "object" || options === null || !("body" in options)) throw new Error("Expected a request body");
    const body = options.body;
    if (typeof body !== "object" || body === null || !("quantity" in body) || typeof body.quantity !== "number") throw new Error("Expected a numeric quantity");
    return body.quantity;
}

const address: ApiSchemas["Address"] = {
    id: addressId,
    userId,
    title: "خانه",
    receiverName: "مشتری واقعی",
    receiverPhone: "09123456789",
    province: "تهران",
    city: "تهران",
    address: "خیابان نمونه",
    postalCode: "1234567890",
    unit: null,
    plaque: null,
    latitude: null,
    longitude: null,
    isDefault: true,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
};

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let host: HTMLDivElement | undefined;
let root: Root | undefined;
let queryClient: QueryClient | undefined;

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

async function mount(withCartView = false, controlStock = product.stock, withDetailActions = false) {
    host = document.createElement("div");
    document.body.append(host);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={queryClient!}>
        {withDetailActions && <ProductActions product={detailProduct} />}
        <ProductCartControl productId={productId} productName={product.name} stock={controlStock} isActive />
        <ProductCartControl productId={productId} productName={product.name} stock={controlStock} isActive />
        {withCartView && <CartView />}
    </QueryClientProvider>));
    await waitForText("افزودن به سبد خرید");
}

async function clickButton(label: string, index = 0) {
    const button = [...(host?.querySelectorAll("button") ?? [])].filter(item => item.getAttribute("aria-label") === label || item.textContent?.includes(label))[index];
    expect(button).toBeDefined();
    await act(async () => {
        button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

function quantityNodes() {
    return [...(host?.querySelectorAll('[aria-live="polite"][aria-atomic="true"]') ?? [])];
}

async function waitForQuantity(value: string, count = 1) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
        if (quantityNodes().filter(node => node.textContent === value).length >= count) return;
        await settle();
    }
    expect(quantityNodes().filter(node => node.textContent === value).length).toBeGreaterThanOrEqual(count);
}

async function waitForButtonCount(label: string, count: number) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
        const matches = [...(host?.querySelectorAll("button") ?? [])].filter(button => button.textContent?.includes(label));
        if (matches.length >= count) return;
        await settle();
    }
    expect([...(host?.querySelectorAll("button") ?? [])].filter(button => button.textContent?.includes(label))).toHaveLength(count);
}

beforeEach(() => {
    currentCart = cartWith(0);
    api.get.mockReset();
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
    navigation.push.mockReset();
    api.get.mockImplementation(async path => {
        if (path === "/cart") return { data: { data: currentCart } };
        if (path === "/users/me/addresses") return { data: { data: [address] } };
        if (path === "/orders") return { data: { data: [] } };
        throw new Error(`Unexpected GET ${path}`);
    });
    api.post.mockImplementation(async (_path, options) => {
        currentCart = cartWith(requestQuantity(options));
        return { data: { data: currentCart } };
    });
    api.patch.mockImplementation(async (_path, options) => {
        currentCart = cartWith(requestQuantity(options));
        return { data: { data: currentCart } };
    });
    api.delete.mockImplementation(async () => {
        currentCart = cartWith(0);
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

describe("shared product cart quantity controls", () => {
    it("adds the product, immediately shows its actual cart quantity in all product surfaces, and synchronizes from cart changes", async () => {
        await mount(true, product.stock, true);
        const detailQuantityNode = quantityNodes()[0];
        expect(detailQuantityNode?.textContent).toBe("۰");
        await clickButton("افزودن به سبد خرید");
        await waitForQuantity("۱", 4);
        expect(quantityNodes()[0]).toBe(detailQuantityNode);
        expect(api.post).toHaveBeenCalledTimes(1);
        expect(api.post).toHaveBeenCalledWith("/cart/items", { body: { productId, quantity: 1 } });
        expect(quantityNodes().slice(0, 2).map(node => node.textContent)).toEqual(["۱", "۱"]);
        expect(quantityNodes().slice(0, 2).every(node => node instanceof HTMLElement && node.style.width === "3ch")).toBe(true);
        const detailAddButton = host?.querySelector<HTMLButtonElement>('button[aria-label="افزودن محصول کنترل تعداد به سبد خرید"]');
        expect(detailAddButton?.disabled).toBe(true);
        expect(detailAddButton?.classList.contains("invisible")).toBe(true);
        const detailIncreaseButton = host?.querySelector<HTMLButtonElement>('button[aria-label="افزایش تعداد محصول کنترل تعداد"]');
        expect(detailIncreaseButton?.disabled).toBe(false);
        const removeAtOne = host?.querySelector<HTMLButtonElement>('button[aria-label="حذف محصول کنترل تعداد از سبد خرید"]');
        expect(removeAtOne?.title).toBe("حذف از سبد خرید");
        expect(removeAtOne?.querySelector("svg")).not.toBeNull();
        expect(host?.querySelector('button[aria-label="کاهش تعداد محصول کنترل تعداد"]')).toBeNull();
        expect(host?.textContent).toContain("در سبد");
        expect(host?.textContent).not.toContain("حذف از سبد");

        const cartIncreaseButtons = [...(host?.querySelectorAll('button[aria-label="افزایش تعداد محصول کنترل تعداد"]') ?? [])];
        const cartIncreaseButton = cartIncreaseButtons.at(-1);
        expect(cartIncreaseButton).toBeDefined();
        await act(async () => {
            cartIncreaseButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        await waitForQuantity("۲", 4);
        expect(api.patch).toHaveBeenCalledWith(`/cart/items/${productId}`, { body: { quantity: 2 } });
        expect(quantityNodes().map(node => node.textContent)).toEqual(["۲", "۲", "۲", "۲"]);
        expect(host?.querySelector('button[aria-label="کاهش تعداد محصول کنترل تعداد"]')).not.toBeNull();
        expect(host?.querySelector('button[aria-label="حذف محصول کنترل تعداد از سبد خرید"]')).toBeNull();
    });

    it("keeps the quantity control width and NumberFlow node stable across a digit-count change", async () => {
        currentCart = cartWith(9);
        await mount(false, 100);
        await waitForQuantity("۹", 2);
        const flowNode = quantityNodes()[0];
        const initialWidth = flowNode instanceof HTMLElement ? flowNode.style.width : undefined;
        expect(initialWidth).toBe("3ch");

        await clickButton("افزایش تعداد محصول کنترل تعداد");
        await waitForQuantity("۱۰", 2);
        expect(quantityNodes()[0]).toBe(flowNode);
        expect(quantityNodes().map(node => node.textContent)).toEqual(["۱۰", "۱۰"]);
        expect(quantityNodes().every(node => node instanceof HTMLElement && node.style.width === initialWidth)).toBe(true);
        expect(api.patch).toHaveBeenCalledWith(`/cart/items/${productId}`, { body: { quantity: 10 } });
    });

    it("shows API failure feedback and allows a later successful retry", async () => {
        api.post.mockRejectedValueOnce(new Error("network failure")).mockImplementationOnce(async (_path, options) => {
            currentCart = cartWith(requestQuantity(options));
            return { data: { data: currentCart } };
        });
        await mount();
        await clickButton("افزودن به سبد خرید");
        await waitForText("تغییر تعداد در سبد انجام نشد");
        expect(api.post).toHaveBeenCalledTimes(1);
        expect(host?.querySelector('[role="alert"]')?.textContent).toContain("تغییر تعداد در سبد انجام نشد");

        await clickButton("افزودن به سبد خرید");
        expect(api.post).toHaveBeenCalledTimes(2);
        await waitForQuantity("۱", 2);
    });

    it("respects stock, prevents duplicate requests, shows minus above one, and removes at one with DELETE", async () => {
        await mount();
        await clickButton("افزودن به سبد خرید");
        await waitForQuantity("۱", 2);
        const plus = [...(host?.querySelectorAll('button[aria-label="افزایش تعداد محصول کنترل تعداد"]') ?? [])][0];
        expect(plus).toBeDefined();
        await act(async () => {
            plus?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            plus?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        await waitForQuantity("۲");
        expect(api.patch).toHaveBeenCalledTimes(1);
        const plusAtLimit = [...(host?.querySelectorAll('button[aria-label="افزایش تعداد محصول کنترل تعداد"]') ?? [])][0];
        expect(plusAtLimit?.hasAttribute("disabled")).toBe(true);

        expect(host?.querySelector('button[aria-label="کاهش تعداد محصول کنترل تعداد"]')).not.toBeNull();
        await clickButton("کاهش تعداد محصول کنترل تعداد");
        await waitForQuantity("۱", 2);
        expect(quantityNodes().map(node => node.textContent)).toEqual(["۱", "۱"]);
        expect(host?.querySelector('button[aria-label="کاهش تعداد محصول کنترل تعداد"]')).toBeNull();
        const removeButtons = [...(host?.querySelectorAll<HTMLButtonElement>('button[aria-label="حذف محصول کنترل تعداد از سبد خرید"]') ?? [])];
        expect(removeButtons).toHaveLength(2);
        expect(removeButtons.every(button => button.title === "حذف از سبد خرید")).toBe(true);
        await clickButton("حذف محصول کنترل تعداد از سبد خرید");
        await waitForButtonCount("افزودن به سبد خرید", 2);
        expect(api.delete).toHaveBeenCalledWith(`/cart/items/${productId}`);
        expect(api.patch).toHaveBeenCalledTimes(2);
        expect(api.patch.mock.calls.every(([, options]) => requestQuantity(options) > 0)).toBe(true);
        await waitForQuantity("۰", 2);
        expect(quantityNodes()).toHaveLength(2);
        const restoredAddButton = host?.querySelector<HTMLButtonElement>('button[aria-label="افزودن محصول کنترل تعداد به سبد خرید"]');
        expect(restoredAddButton?.disabled).toBe(false);
        expect(restoredAddButton?.classList.contains("visible")).toBe(true);
    });
});
