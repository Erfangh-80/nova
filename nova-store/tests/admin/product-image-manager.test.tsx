// @vitest-environment happy-dom

import { act, useCallback, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query/client";
import type { ProductImageDraft } from "@/features/admin/components/product-image-manager";

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
import { ProductImageManager } from "@/features/admin/components/product-image-manager";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const imageId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const nativeCreateObjectURL = URL.createObjectURL;
const nativeRevokeObjectURL = URL.revokeObjectURL;
let root: Root | undefined;
let host: HTMLDivElement | undefined;
const onChange = vi.fn<(images: ProductImageDraft[]) => void>();
let previews: string[];

function Harness({ existingProductId }: { existingProductId?: string }) {
    const [images, setImages] = useState<ProductImageDraft[]>([]);
    const changed = useCallback((next: ProductImageDraft[]) => { onChange(next); setImages(next); }, []);
    return <ProductImageManager productId={existingProductId} images={images} onChange={changed} />;
}

async function mount(existingProductId?: string) {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={createQueryClient()}><Harness existingProductId={existingProductId} /></QueryClientProvider>));
    await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
}
async function settle() {
    await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
}
function file(name: string, type = "image/png") {
    return new File([new Uint8Array([137, 80, 78, 71])], name, { type });
}
async function select(input: HTMLInputElement, files: File[]) {
    Object.defineProperty(input, "files", { configurable: true, value: files });
    await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
    await settle();
}
async function click(target: Element) {
    await act(async () => target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
}

beforeEach(() => {
    onChange.mockClear();
    previews = [];
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => { const url = `blob:preview-${previews.length}`; previews.push(url); return url; }) });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    vi.stubGlobal("createImageBitmap", async () => ({ width: 640, height: 480, close() {} }) as ImageBitmap);
    api.get.mockReset().mockResolvedValue({ data: { data: [] } });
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

describe("ProductImageManager", () => {
    it("renders an accessible drop area, accepts multiple files, and shows real local previews", async () => {
        await mount();
        expect(host!.querySelector("label[for]")?.textContent).toContain("تصاویر را اینجا رها کنید");
        expect(host!.textContent).toContain("JPEG، PNG یا WebP");
        const input = host!.querySelector<HTMLInputElement>('input[aria-label="انتخاب چند تصویر محصول"]')!;
        await select(input, [file("front.png"), file("side.webp", "image/webp")]);
        expect(host!.querySelectorAll("article[data-image-key]")).toHaveLength(2);
        expect(host!.querySelectorAll('img[src^="blob:preview-"]')).toHaveLength(3);
        expect(host!.textContent).toContain("front.png");
        expect(host!.textContent).toContain("side.webp");
        expect(onChange).toHaveBeenCalled();
    });

    it("supports primary selection, keyboard reorder controls, and removal", async () => {
        await mount();
        const input = host!.querySelector<HTMLInputElement>('input[aria-label="انتخاب چند تصویر محصول"]')!;
        await select(input, [file("front.png"), file("side.png")]);
        await click(host!.querySelector<HTMLButtonElement>('button[aria-label="تنظیم تصویر 2 به‌عنوان تصویر اصلی"]')!);
        expect(host!.querySelectorAll("figure img")).toHaveLength(1);
        expect((host!.querySelector("figure img") as HTMLImageElement).src).toContain(previews[previews.length - 1]);
        await click(host!.querySelector<HTMLButtonElement>('button[aria-label="انتقال تصویر 2 به ابتدای گالری"]')!);
        const names = [...host!.querySelectorAll("article[data-image-name]")].map(element => element.getAttribute("data-image-name"));
        expect(names).toEqual(["side.png", "front.png"]);
        await click(host!.querySelector<HTMLButtonElement>('button[aria-label="حذف تصویر 1"]')!);
        expect(host!.querySelectorAll("article[data-image-key]")).toHaveLength(1);
        expect(URL.revokeObjectURL).toHaveBeenCalled();
    });

    it("reports per-file validation errors instead of adding invalid files", async () => {
        await mount();
        const input = host!.querySelector<HTMLInputElement>('input[aria-label="انتخاب چند تصویر محصول"]')!;
        await select(input, [file("vector.svg", "image/svg+xml"), new File([new Uint8Array(8 * 1024 * 1024 + 1)], "large.png", { type: "image/png" })]);
        expect(host!.textContent).toContain("فقط فایل‌های JPEG، PNG و WebP پشتیبانی می‌شوند");
        expect(host!.textContent).toContain("حجم فایل باید حداکثر ۸ مگابایت باشد");
        expect(host!.querySelectorAll("article[data-image-key]")).toHaveLength(0);
    });

    it("loads existing server images and previews a staged replacement", async () => {
        api.get.mockResolvedValue({ data: { data: [{
            id: imageId, productId, url: `/media/products/${imageId}`, mimeType: "image/webp", width: 640, height: 480,
            altText: "نمای جلو", sortOrder: 0, isPrimary: true, createdAt: "2026-01-01T00:00:00.000Z",
        }] } });
        await mount(productId);
        await settle();
        expect(api.get).toHaveBeenCalledWith(`/products/${productId}/images`);
        expect((host!.querySelector("figure img") as HTMLImageElement).src).toContain(encodeURIComponent(`/api/media/products/${imageId}`));
        const replacement = host!.querySelector<HTMLInputElement>(`input[aria-label="انتخاب فایل جایگزین برای تصویر 1"]`)!;
        await select(replacement, [file("replacement.png")]);
        expect(host!.querySelector('figure img[src^="blob:preview-"]')).not.toBeNull();
        expect(host!.textContent).toContain("تصویر جایگزین آماده");
    });

    it("renders a fallback for a product with no images", async () => {
        await mount();
        expect(host!.textContent).toContain("هنوز تصویری انتخاب نشده است");
    });

    it("adds dropped files through the same validation and preview flow", async () => {
        await mount();
        const dropZone = host!.querySelector("label[for]")!;
        const event = new Event("drop", { bubbles: true, cancelable: true });
        Object.defineProperty(event, "dataTransfer", { value: { files: [file("dropped.png")] } });
        await act(async () => dropZone.dispatchEvent(event));
        await settle();
        expect(host!.querySelectorAll('img[src^="blob:"]')).toHaveLength(2);
        expect(host!.textContent).toContain("dropped.png");
    });
});
