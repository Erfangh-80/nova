// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query/client";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
import { CategoryManager } from "@/features/admin/components/catalog-manager";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const categoryId = "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e";
const baseCategory = { id: categoryId, name: "کتاب", slug: "books", description: null, parentId: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
type TestCategory = { id: string; name: string; slug: string; description: string | null; parentId: string | null; createdAt: string; updatedAt: string };
let records: TestCategory[];
let root: Root | undefined;
let host: HTMLDivElement | undefined;

const dialogPrototype = HTMLDialogElement.prototype;
if (!dialogPrototype.showModal) dialogPrototype.showModal = function () { this.setAttribute("open", ""); };
if (!dialogPrototype.close) dialogPrototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };

async function mount() {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={createQueryClient()}><CategoryManager /></QueryClientProvider>));
    await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
}
async function click(target: Element) {
    await act(async () => { target.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
}
async function fill(id: string, value: string) {
    const input = host!.querySelector<HTMLInputElement>(`#${id}`)!;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
        setter.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
    });
}
async function submitDialog() {
    await act(async () => {
        host!.querySelector("dialog[open] form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

beforeEach(() => {
    records = [{ ...baseCategory }];
    api.get.mockReset().mockImplementation(async () => ({ data: { data: records, meta: { page: 1, limit: 100, total: records.length, totalPages: 1 } } }));
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
});
afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
});

describe("admin category management dialogs", () => {
    it("validates and creates categories inside a responsive dialog", async () => {
        api.post.mockImplementation(async (_path: string, { body }: { body: Record<string, unknown> }) => {
            const created = { ...baseCategory, id: "c2c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e", name: String(body.name), slug: String(body.slug), description: body.description as string | null, parentId: body.parentId as string | null };
            records = [...records, created];
            return { data: { data: created } };
        });
        await mount();
        await click([...host!.querySelectorAll("button")].find(button => button.textContent?.includes("افزودن دسته‌بندی"))!);
        expect(host!.querySelector("dialog[open]")).not.toBeNull();
        await submitDialog();
        expect(host!.textContent).toContain("نام دسته‌بندی الزامی است.");
        expect(api.post).not.toHaveBeenCalled();
        await fill("category-name", "لوازم جانبی");
        await fill("category-slug", "accessories");
        await submitDialog();
        expect(api.post).toHaveBeenCalledTimes(1);
        expect(host!.querySelector("dialog[open]")).toBeNull();
        expect(host!.textContent).toContain("دسته‌بندی ایجاد شد.");
        expect(host!.textContent).toContain("لوازم جانبی");
    });

    it("edits a row in a dialog and confirms deletion before calling the API", async () => {
        api.patch.mockImplementation(async (_path: string, { body }: { body: Record<string, unknown> }) => {
            records = records.map(record => record.id === categoryId ? { ...record, name: String(body.name), slug: String(body.slug) } : record);
            return { data: { data: records[0] } };
        });
        api.delete.mockImplementation(async () => { records = []; return { data: { data: { id: categoryId, deleted: true } } }; });
        await mount();
        await click(host!.querySelector<HTMLButtonElement>(`button[aria-label="ویرایش ${baseCategory.name}"]`)!);
        expect(host!.querySelector("dialog[open]")?.textContent).toContain("ویرایش دسته‌بندی");
        await fill("category-name", "کتاب‌های تازه");
        await fill("category-slug", "new-books");
        await submitDialog();
        expect(api.patch).toHaveBeenCalledTimes(1);
        expect(host!.textContent).toContain("کتاب‌های تازه");

        await click(host!.querySelector<HTMLButtonElement>('button[aria-label^="حذف"]')!);
        expect(host!.querySelector("dialog[open]")?.textContent).toContain("تأیید حذف دسته‌بندی");
        expect(api.delete).not.toHaveBeenCalled();
        await click([...host!.querySelectorAll("dialog[open] button")].find(button => button.textContent?.includes("انصراف"))!);
        expect(api.delete).not.toHaveBeenCalled();
        await click(host!.querySelector<HTMLButtonElement>('button[aria-label^="حذف"]')!);
        await click([...host!.querySelectorAll("dialog[open] button")].find(button => button.textContent?.includes("حذف دسته‌بندی"))!);
        await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
        expect(api.delete).toHaveBeenCalledTimes(1);
        expect(host!.textContent).toContain("دسته‌بندی «کتاب‌های تازه» حذف شد.");
        expect(host!.textContent).toContain("هنوز دسته‌بندی‌ای ثبت نشده است");
    });

    it("keeps the delete confirmation open and does not report success when deletion fails", async () => {
        api.delete.mockRejectedValue(new Error("dependency conflict"));
        await mount();
        await click(host!.querySelector<HTMLButtonElement>(`button[aria-label="حذف ${baseCategory.name}"]`)!);
        await click([...host!.querySelectorAll("dialog[open] button")].find(button => button.textContent?.includes("حذف دسته‌بندی"))!);
        await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
        expect(host!.querySelector("dialog[open]")).not.toBeNull();
        expect(host!.textContent).toContain("ذخیره اطلاعات ناموفق بود");
        expect(host!.textContent).not.toContain("دسته‌بندی «کتاب» حذف شد.");
    });
});
