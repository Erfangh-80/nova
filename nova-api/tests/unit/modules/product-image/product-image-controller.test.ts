import { describe, expect, it, vi } from "vitest";
import { createProductImageController } from "../../../../src/modules/product-image/interface/http/product-image.controller.js";
import type { ProductImageRepository } from "../../../../src/modules/product-image/application/ports/product-image.repository.js";
import type { ProductImageStorage } from "../../../../src/modules/product-image/application/ports/product-image-storage.js";
import sharp from "sharp";

const productId = "00000000-0000-4000-8000-000000000001";
const requestKey = "00000000-0000-4000-8000-000000000002";
async function validPng() { return sharp({ create: { width: 2, height: 2, channels: 3, background: "red" } }).png().toBuffer(); }
function createResponse() {
    const response = { statusCode: 0, body: undefined as unknown, status(code: number) { this.statusCode = code; return this; }, json(body: unknown) { this.body = body; return this; } };
    return response;
}
function req(buffer: Buffer) {
    return { params: { productId }, body: {}, file: { buffer, mimetype: "image/png" }, header: (name: string) => name === "Idempotency-Key" ? requestKey : undefined } as never;
}
function repository(add: ProductImageRepository["add"]): ProductImageRepository {
    return { add, findById: vi.fn(), findStorageKeyById: vi.fn(), listByProductId: vi.fn(), update: vi.fn(), replace: vi.fn(), reorder: vi.fn(), setPrimary: vi.fn(), delete: vi.fn() } as unknown as ProductImageRepository;
}

describe("product image upload failure compensation", () => {
    it("passes a storage failure to the global error handler without a DB write", async () => {
        const storage: ProductImageStorage = { write: vi.fn().mockRejectedValue(new Error("disk unavailable")), read: vi.fn(), delete: vi.fn(), list: vi.fn() };
        const add = vi.fn();
        const next = vi.fn();
        await createProductImageController(repository(add), storage).add(req(await validPng()), createResponse() as never, next);
        expect(add).not.toHaveBeenCalled();
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: "disk unavailable" }));
    });
    it("removes a newly stored object when the database write fails", async () => {
        const storage: ProductImageStorage = { write: vi.fn().mockResolvedValue({ storageKey: "00000000-0000-4000-8000-000000000003.webp" }), read: vi.fn(), delete: vi.fn().mockResolvedValue(undefined), list: vi.fn() };
        const add = vi.fn().mockRejectedValue(new Error("database unavailable"));
        const next = vi.fn();
        await createProductImageController(repository(add), storage).add(req(await validPng()), createResponse() as never, next);
        expect(storage.delete).toHaveBeenCalledWith("00000000-0000-4000-8000-000000000003.webp");
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: "database unavailable" }));
    });
});
