// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query/client";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
import { ProductManager } from "@/features/admin/components/catalog-manager";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const categoryId = "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e";
const productId = "c1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e";
const category = { id: categoryId, name: "لوازم جانبی", slug: "accessories", description: null, parentId: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
const baseProduct = { id: productId, name: "هدفون", slug: "headphones", description: null, price: "1250000.5", stock: 4, status: "PUBLISHED" as const, isActive: true, categoryId, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
let products: typeof baseProduct[];
let root: Root | undefined;
let host: HTMLDivElement | undefined;
const dialogPrototype = HTMLDialogElement.prototype;
if (!dialogPrototype.showModal) dialogPrototype.showModal = function () { this.setAttribute("open", ""); };
if (!dialogPrototype.close) dialogPrototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };

async function mount() {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={createQueryClient()}><ProductManager /></QueryClientProvider>));
    await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
}
async function click(target: Element) {
    await act(async () => { target.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
}
async function fillInput(id: string, value: string) {
    const input = host!.querySelector<HTMLInputElement>(`#${id}`)!;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => { setter.call(input, value); input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); });
}
async function submitDialog() {
    await act(async () => { host!.querySelector("dialog[open] form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 0)); });
}

beforeEach(() => {
    products = [];
    api.get.mockReset().mockImplementation(async (path: string) => ({ data: path === "/products" ? { data: products, meta: { page: 1, limit: 100, total: products.length, totalPages: 1 } } : { data: [category], meta: { page: 1, limit: 100, total: 1, totalPages: 1 } } }));
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
});
afterEach(async () => { if (root) await act(async () => root!.unmount()); host?.remove(); root = undefined; host = undefined; });

describe("admin product management dialogs", () => {
    it("creates and edits products through validated dialogs without converting API prices", async () => {
        api.post.mockImplementation(async (_path: string, { body }: { body: Record<string, unknown> }) => {
            const created = { ...baseProduct, ...body, id: productId, description: body.description as string || null } as typeof baseProduct;
            products = [created];
            return { data: { data: created } };
        });
        api.patch.mockImplementation(async (_path: string, { body }: { body: Record<string, unknown> }) => {
            products = products.map(product => ({ ...product, ...body }));
            return { data: { data: products[0] } };
        });
        await mount();
        expect(host!.querySelector("dialog[open]")).toBeNull();
        await click([...host!.querySelectorAll("button")].find(button => button.textContent?.includes("افزودن محصول"))!);
        expect(host!.querySelector("dialog[open]")).not.toBeNull();
        await submitDialog();
        expect(host!.textContent).toContain("نام محصول الزامی است.");
        expect(api.post).not.toHaveBeenCalled();

        await fillInput("product-name", "هدفون بی‌سیم");
        await fillInput("product-slug", "wireless-headphones");
        await fillInput("product-price", "1250000.5");
        await fillInput("product-stock", "12");
        const categorySelect = host!.querySelector<HTMLSelectElement>("#product-categoryId")!;
        await act(async () => { categorySelect.value = categoryId; categorySelect.dispatchEvent(new Event("change", { bubbles: true })); });
        await submitDialog();
        expect(api.post).toHaveBeenCalledTimes(1);
        expect(api.post.mock.calls[0][1].body.price).toBe("1250000.5");
        expect(host!.textContent).toContain("۱٬۲۵۰٬۰۰۰٫۵ تومان");
        expect(host!.querySelector("dialog[open]")).toBeNull();

        await click(host!.querySelector<HTMLButtonElement>(`button[aria-label="ویرایش هدفون بی‌سیم"]`)!);
        await fillInput("product-name", "هدفون بی‌سیم نسل دوم");
        await submitDialog();
        expect(api.patch).toHaveBeenCalledTimes(1);
        expect(host!.textContent).toContain("هدفون بی‌سیم نسل دوم");
    });

    it("requires explicit confirmation before product deletion and keeps failures visible", async () => {
        products = [{ ...baseProduct }];
        api.delete.mockRejectedValue(new Error("delete failed"));
        await mount();
        await click(host!.querySelector<HTMLButtonElement>(`button[aria-label="حذف ${baseProduct.name}"]`)!);
        expect(host!.querySelector("dialog[open]")?.textContent).toContain("تأیید حذف محصول");
        expect(api.delete).not.toHaveBeenCalled();
        await click([...host!.querySelectorAll("dialog[open] button")].find(button => button.textContent?.includes("حذف محصول"))!);
        await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
        expect(api.delete).toHaveBeenCalledTimes(1);
        expect(host!.querySelector("dialog[open]")).not.toBeNull();
        expect(host!.textContent).toContain("ذخیره اطلاعات ناموفق بود");
        expect(host!.textContent).not.toContain("محصول «هدفون» حذف شد.");
    });
});
