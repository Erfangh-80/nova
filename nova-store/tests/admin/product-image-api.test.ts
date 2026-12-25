import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductImageDraft } from "@/features/admin/components/product-image-manager";

const { api } = vi.hoisted(() => ({
    api: { post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
import { saveProductImageGallery } from "@/features/admin/product-image-api";

const productId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const firstId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const secondId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
function serverImage(id: string, isPrimary: boolean) {
    return { id, productId, url: `/media/products/${id}`, mimeType: "image/webp", width: 10, height: 10, altText: "", sortOrder: 0, isPrimary, createdAt: "2026-01-01T00:00:00.000Z" };
}
function newDraft(key: string, isPrimary: boolean): ProductImageDraft {
    return { kind: "new", key, file: new File([new Uint8Array([1, 2, 3])], `${key}.png`, { type: "image/png" }), uploadRequestId: `request-${key}`, altText: key, isPrimary, deleted: false };
}

afterEach(() => vi.clearAllMocks());
beforeEach(() => {
    api.post.mockReset(); api.put.mockReset(); api.patch.mockReset(); api.delete.mockReset();
});

describe("product image gallery persistence", () => {
    it("persists uploads, chosen primary, and explicit gallery order", async () => {
        api.post
            .mockResolvedValueOnce({ data: { data: serverImage(firstId, true) } })
            .mockResolvedValueOnce({ data: { data: serverImage(secondId, true) } });
        api.patch
            .mockResolvedValueOnce({ data: { data: [serverImage(firstId, false), serverImage(secondId, true)] } })
            .mockResolvedValueOnce({ data: { data: serverImage(secondId, true) } });
        const progress = vi.fn();
        const uploading = vi.fn();

        const saved = await saveProductImageGallery(productId, [newDraft("first", false), newDraft("second", true)], progress, uploading);

        expect(api.post).toHaveBeenCalledTimes(2);
        expect((api.post.mock.calls[1]![1] as { headers: Record<string, string> }).headers["Idempotency-Key"]).toBe("request-second");
        expect(api.patch.mock.calls[0]![0]).toBe(`/products/${productId}/images/order`);
        expect(api.patch.mock.calls[0]![1]).toEqual({ body: { imageIds: [firstId, secondId] } });
        expect(api.patch.mock.calls[1]![0]).toBe(`/products/${productId}/images/${secondId}/primary`);
        expect(saved.map(image => image.kind === "existing" && image.id)).toEqual([firstId, secondId]);
        expect(saved.map(image => image.isPrimary)).toEqual([false, true]);
        expect(uploading).toHaveBeenNthCalledWith(1, "first");
        expect(uploading).toHaveBeenLastCalledWith(undefined);
        expect(progress).toHaveBeenCalled();
    });

    it("keeps primary intent and previous metadata when replacing an existing image", async () => {
        api.put.mockResolvedValue({ data: { data: { ...serverImage(firstId, false), altText: "old primary" } } });
        api.patch
            .mockResolvedValueOnce({ data: { data: [serverImage(firstId, false), serverImage(secondId, true)] } })
            .mockResolvedValueOnce({ data: { data: serverImage(secondId, true) } });
        const first: ProductImageDraft = { kind: "existing", key: firstId, id: firstId, url: `/media/products/${firstId}`, altText: "old primary", originalAltText: "old primary", isPrimary: false, originalIsPrimary: true, replacementFile: new File(["replacement"], "replacement.png", { type: "image/png" }), replacementRequestId: "replace-key", deleted: false };
        const second: ProductImageDraft = { kind: "existing", key: secondId, id: secondId, url: `/media/products/${secondId}`, altText: "secondary", originalAltText: "secondary", isPrimary: true, originalIsPrimary: false, deleted: false };

        const saved = await saveProductImageGallery(productId, [first, second], vi.fn());

        expect(api.put).toHaveBeenCalledOnce();
        expect(api.patch.mock.calls.at(-1)?.[0]).toBe(`/products/${productId}/images/${secondId}/primary`);
        expect(saved[0]).toMatchObject({ kind: "existing", id: firstId, originalIsPrimary: false, isPrimary: false });
        expect(saved[1]).toMatchObject({ kind: "existing", id: secondId, originalIsPrimary: true, isPrimary: true });
    });

    it("always clears per-image upload progress after a failed request", async () => {
        api.post.mockRejectedValue(new Error("temporary upload failure"));
        const uploading = vi.fn();
        const uploadError = vi.fn();
        const progress = vi.fn();

        await expect(saveProductImageGallery(productId, [newDraft("retry-me", true)], progress, uploading, uploadError)).rejects.toThrow("temporary upload failure");

        expect(uploading.mock.calls).toEqual([["retry-me"], [undefined]]);
        expect(uploadError.mock.calls).toEqual([[undefined], [{ key: "retry-me", message: "temporary upload failure" }]]);
        expect(progress).not.toHaveBeenCalled();
    });
});
