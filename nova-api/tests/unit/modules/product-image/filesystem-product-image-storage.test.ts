import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { filesystemProductImageStorage } from "../../../../src/modules/product-image/infrastructure/storage/filesystem-product-image-storage.js";

let dir: string | undefined;
const previous = process.env.PRODUCT_IMAGE_STORAGE_PATH;
afterEach(async () => { if (dir) await rm(dir, { recursive: true, force: true }); dir = undefined; if (previous === undefined) delete process.env.PRODUCT_IMAGE_STORAGE_PATH; else process.env.PRODUCT_IMAGE_STORAGE_PATH = previous; });

describe("filesystem product image storage", () => {
    it("writes opaque keys, reads and deletes stored bytes", async () => {
        dir = await mkdtemp(path.join(os.tmpdir(), "nova-images-"));
        process.env.PRODUCT_IMAGE_STORAGE_PATH = dir;
        const bytes = Buffer.from("sanitized image");
        const { storageKey } = await filesystemProductImageStorage.write(bytes);
        expect(storageKey).toMatch(/^[0-9a-f-]{36}\.webp$/i);
        expect(await filesystemProductImageStorage.read(storageKey)).toEqual(bytes);
        expect(await filesystemProductImageStorage.list()).toHaveLength(1);
        await filesystemProductImageStorage.delete(storageKey);
        expect(await filesystemProductImageStorage.read(storageKey)).toBeNull();
    });
    it("rejects traversal and arbitrary keys", async () => {
        dir = await mkdtemp(path.join(os.tmpdir(), "nova-images-"));
        process.env.PRODUCT_IMAGE_STORAGE_PATH = dir;
        await expect(filesystemProductImageStorage.read("../../secret.webp")).rejects.toThrow("Invalid product image storage key");
    });
    it("requires an explicit durable root in production", async () => {
        dir = await mkdtemp(path.join(os.tmpdir(), "nova-images-"));
        delete process.env.PRODUCT_IMAGE_STORAGE_PATH;
        const environment = process.env.NODE_ENV;
        process.env.NODE_ENV = "production";
        try { await expect(filesystemProductImageStorage.list()).rejects.toThrow("durable shared volume"); }
        finally { if (environment === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = environment; }
    });
});
