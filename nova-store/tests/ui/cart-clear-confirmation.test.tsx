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
vi.mock("@/features/products/components/persian-number-flow", async () => {
    const React = await vi.importActual<typeof import("react")>("react");
    return { PersianNumberFlow: ({ value }: { value: number }) => React.createElement("span", { "data-flow-value": value }, value.toLocaleString("fa-IR")) };
});

import { CartView } from "@/features/cart/components/cart-view";

const productId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const addressId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
type Cart = ApiSchemas["Cart"];
const product: ApiSchemas["CartProduct"] = { id: productId, name: "محصول آزمایشی", slug: "test-product", price: "1000", stock: 4, images: [] };
const address: ApiSchemas["Address"] = {
    id: addressId,
    userId,
    title: "خانه",
    receiverName: "مشتری",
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

function cartWith(quantity: number): Cart {
    const items: ApiSchemas["CartItem"][] = quantity > 0 ? [{ id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", productId, quantity, unitPrice: "1000", lineTotal: `${quantity * 1000}.00`, product }] : [];
    return { id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", items, totalQuantity: quantity, totalPrice: `${quantity * 1000}.00` };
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

async function clickText(text: string) {
    const button = [...(host?.querySelectorAll("button") ?? [])].find(item => item.textContent?.includes(text));
    expect(button).toBeDefined();
    await act(async () => {
        button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

async function mount() {
    host = document.createElement("div");
    document.body.append(host);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={queryClient!}><CartView /></QueryClientProvider>));
    await waitForText("خالی کردن سبد");
}

beforeEach(() => {
    currentCart = cartWith(2);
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
    api.delete.mockImplementation(async path => {
        if (path !== "/cart") throw new Error(`Unexpected DELETE ${path}`);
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

describe("application cart-clear confirmation", () => {
    it("requires the exact explicit confirmation action and cancels without an API request", async () => {
        await mount();
        await clickText("خالی کردن سبد");
        await waitForText("همهٔ اقلام سبد خرید حذف خواهند شد");
        expect(host?.textContent).toContain("بله، سبد خرید خالی شود");
        expect(api.delete).not.toHaveBeenCalled();

        await clickText("انصراف");
        expect(api.delete).not.toHaveBeenCalled();
        expect(host?.querySelector("dialog")?.open).toBe(false);
    });

    it("closes on Escape and backdrop interaction without clearing the cart", async () => {
        await mount();
        await clickText("خالی کردن سبد");
        const dialog = host?.querySelector("dialog");
        expect(dialog?.open).toBe(true);
        await act(async () => {
            dialog?.dispatchEvent(new Event("cancel", { cancelable: true }));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(dialog?.open).toBe(false);
        expect(api.delete).not.toHaveBeenCalled();

        await clickText("خالی کردن سبد");
        await act(async () => {
            dialog?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(dialog?.open).toBe(false);
        expect(api.delete).not.toHaveBeenCalled();
    });

    it("clears the backend cart only after confirmation and displays recoverable failures", async () => {
        api.delete.mockRejectedValueOnce(new Error("network failure"));
        await mount();
        await clickText("خالی کردن سبد");
        await clickText("بله، سبد خرید خالی شود");
        await waitForText("خالی کردن سبد خرید انجام نشد");
        expect(api.delete).toHaveBeenCalledTimes(1);
        expect(host?.querySelector("dialog")?.open).toBe(true);

        await clickText("بله، سبد خرید خالی شود");
        await waitForText("سبد خرید خالی است");
        expect(api.delete).toHaveBeenCalledTimes(2);
        expect(api.delete).toHaveBeenLastCalledWith("/cart");
    });
});
