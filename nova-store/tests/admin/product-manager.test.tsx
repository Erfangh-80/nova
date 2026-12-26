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
const baseProduct = { id: productId, name: "هدفون", slug: "headphones", description: null, price: "1250000.5", stock: 4, status: "PUBLISHED" as "PUBLISHED" | "DRAFT", isActive: true, categoryId, images: [], createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
let products: typeof baseProduct[];
let root: Root | undefined;
let host: HTMLDivElement | undefined;
const dialogPrototype = HTMLDialogElement.prototype;
const nativeCreateObjectURL = URL.createObjectURL;
const nativeRevokeObjectURL = URL.revokeObjectURL;
let previewIndex = 0;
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
async function selectProductImages(files: File[]) {
    const input = host!.querySelector<HTMLInputElement>('input[aria-label="انتخاب چند تصویر محصول"]')!;
    Object.defineProperty(input, "files", { configurable: true, value: files });
    await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
    await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
}
async function submitDialog() {
    await act(async () => { host!.querySelector("dialog[open] form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 0)); });
}

beforeEach(() => {
    previewIndex = 0;
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => `blob:product-test-${previewIndex++}`) });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    vi.stubGlobal("createImageBitmap", async () => ({ width: 64, height: 64, close() {} }) as ImageBitmap);
    products = [];
    api.get.mockReset().mockImplementation(async (path: string, options?: { query?: Record<string, string | number | boolean> }) => {
        if (path.endsWith("/images")) return { data: { data: [] } };
        if (path === "/admin/products") {
            const query = options?.query ?? {};
            const filtered = products.filter(product =>
                (!query.status || product.status === query.status) &&
                (typeof query.isActive !== "boolean" || product.isActive === query.isActive) &&
                (!query.search || product.name.toLowerCase().includes(String(query.search).toLowerCase()))
            );
            const page = Number(query.page ?? 1);
            const limit = Number(query.limit ?? 20);
            const start = (page - 1) * limit;
            return { data: { data: filtered.slice(start, start + limit), meta: { page, limit, total: filtered.length, totalPages: Math.ceil(filtered.length / limit) } } };
        }
        return { data: { data: [category], meta: { page: 1, limit: 100, total: 1, totalPages: 1 } } };
    });
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
});
afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove(); root = undefined; host = undefined;
    vi.unstubAllGlobals();
    if (nativeCreateObjectURL) Object.defineProperty(URL, "createObjectURL", { configurable: true, value: nativeCreateObjectURL });
    else delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
    if (nativeRevokeObjectURL) Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: nativeRevokeObjectURL });
    else delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL;
});

describe("admin product management dialogs", () => {
    it("creates and edits products through validated dialogs without converting API prices", async () => {
        api.post.mockImplementation(async (_path: string, { body }: { body: FormData | Record<string, unknown> }) => {
            const productValues = body instanceof FormData
                ? JSON.parse(String(body.get("product"))) as Record<string, unknown>
                : body;
            const created = { ...baseProduct, ...productValues, id: productId, description: productValues.description as string || null } as typeof baseProduct;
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
        const submittedProduct = api.post.mock.calls[0][1].body as Record<string, unknown>;
        expect(submittedProduct.price).toBe("1250000.5");
        expect(submittedProduct.status).toBe("DRAFT");
        expect(host!.textContent).toContain("۱٬۲۵۰٬۰۰۰٫۵ تومان");
        expect(host!.querySelector("dialog[open]")).toBeNull();

        await click(host!.querySelector<HTMLButtonElement>(`button[aria-label="ویرایش هدفون بی‌سیم"]`)!);
        await fillInput("product-name", "هدفون بی‌سیم نسل دوم");
        await submitDialog();
        expect(api.patch).toHaveBeenCalledTimes(1);
        expect(host!.textContent).toContain("هدفون بی‌سیم نسل دوم");
    });

    it("shows draft and inactive records and refetches the separate admin list by status", async () => {
        products = [{ ...baseProduct, status: "DRAFT", isActive: false }];
        await mount();
        expect(host!.textContent).toContain("پیش‌نویس · غیرفعال");
        expect(api.get).toHaveBeenCalledWith("/admin/products", { query: expect.objectContaining({ page: 1, limit: 20 }) });

        const statusFilter = host!.querySelectorAll("select")[0] as HTMLSelectElement;
        await act(async () => {
            statusFilter.value = "DRAFT";
            statusFilter.dispatchEvent(new Event("change", { bubbles: true }));
        });
        await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
        const productCalls = api.get.mock.calls.filter(call => call[0] === "/admin/products");
        expect(productCalls.at(-1)?.[1].query.status).toBe("DRAFT");

        const activeFilter = host!.querySelectorAll("select")[1] as HTMLSelectElement;
        await act(async () => {
            activeFilter.value = "false";
            activeFilter.dispatchEvent(new Event("change", { bubbles: true }));
        });
        await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
        const latestProductCall = api.get.mock.calls.filter(call => call[0] === "/admin/products").at(-1);
        expect(latestProductCall?.[1].query.isActive).toBe(false);
    });

    it("submits real multiple-image multipart data and preserves form/gallery state on upload failure", async () => {
        api.post.mockRejectedValue(new Error("upload temporarily failed"));
        await mount();
        await click([...host!.querySelectorAll("button")].find(button => button.textContent?.includes("افزودن محصول"))!);
        await fillInput("product-name", "دوربین با تصاویر");
        await fillInput("product-slug", "camera-with-images");
        await fillInput("product-price", "1250");
        await fillInput("product-stock", "2");
        const categorySelect = host!.querySelector<HTMLSelectElement>("#product-categoryId")!;
        await act(async () => { categorySelect.value = categoryId; categorySelect.dispatchEvent(new Event("change", { bubbles: true })); });
        await selectProductImages([
            new File([new Uint8Array([1, 2, 3])], "front.png", { type: "image/png" }),
            new File([new Uint8Array([4, 5, 6])], "back.webp", { type: "image/webp" }),
        ]);
        await submitDialog();
        expect(api.post).toHaveBeenCalledTimes(1);
        const body = api.post.mock.calls[0][1].body as FormData;
        expect(body.get("product")).toContain("camera-with-images");
        expect(body.getAll("images")).toHaveLength(2);
        expect(body.get("altTexts")).toBe(JSON.stringify(["", ""]));
        expect(body.get("primaryIndex")).toBe("0");
        expect(host!.querySelector("dialog[open]")).not.toBeNull();
        expect((host!.querySelector<HTMLInputElement>("#product-name")!).value).toBe("دوربین با تصاویر");
        expect(host!.textContent).toContain("front.png");
        expect(host!.textContent).toContain("back.webp");
        expect(host!.textContent).toContain("ذخیره اطلاعات ناموفق بود. دوباره تلاش کنید.");
    });

    it("prevents duplicate product submissions while the API request is pending", async () => {
        let resolvePost: ((value: { data: { data: typeof baseProduct } }) => void) | undefined;
        api.post.mockImplementation(() => new Promise(resolve => { resolvePost = resolve; }));
        await mount();
        await click([...host!.querySelectorAll("button")].find(button => button.textContent?.includes("افزودن محصول"))!);
        await fillInput("product-name", "دوربین");
        await fillInput("product-slug", "camera");
        await fillInput("product-price", "1250");
        await fillInput("product-stock", "2");
        const categorySelect = host!.querySelector<HTMLSelectElement>("#product-categoryId")!;
        await act(async () => { categorySelect.value = categoryId; categorySelect.dispatchEvent(new Event("change", { bubbles: true })); });
        const form = host!.querySelector("dialog[open] form")!;
        await act(async () => {
            form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
            form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(api.post).toHaveBeenCalledTimes(1);
        resolvePost?.({ data: { data: baseProduct } });
        await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
        expect(host!.querySelector("dialog[open]")).toBeNull();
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
