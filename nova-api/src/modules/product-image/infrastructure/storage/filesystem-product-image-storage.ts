import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ProductImageStorage } from "../../application/ports/product-image-storage.js";

const KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i;

function getRoot(): string {
    const configured = process.env.PRODUCT_IMAGE_STORAGE_PATH?.trim();
    if (process.env.NODE_ENV === "production" && !configured) {
        throw new Error("PRODUCT_IMAGE_STORAGE_PATH must point to a durable shared volume in production.");
    }
    return path.resolve(configured || path.join(process.cwd(), "var", "product-images"));
}

function resolveKey(key: string): string {
    if (!KEY_PATTERN.test(key)) throw new Error("Invalid product image storage key.");
    const root = getRoot();
    const target = path.resolve(root, key);
    if (path.dirname(target) !== root) throw new Error("Invalid product image storage key.");
    return target;
}

export const filesystemProductImageStorage: ProductImageStorage = {
    async write(bytes) {
        const root = getRoot();
        await mkdir(root, { recursive: true, mode: 0o750 });
        const storageKey = `${randomUUID()}.webp`;
        const target = resolveKey(storageKey);
        const temporary = path.join(root, `.${randomUUID()}.tmp`);
        try {
            await writeFile(temporary, bytes, { flag: "wx", mode: 0o640 });
            await rename(temporary, target);
        } catch (error) {
            await rm(temporary, { force: true }).catch(() => undefined);
            throw error;
        }
        return { storageKey };
    },
    async read(storageKey) {
        try {
            return await readFile(resolveKey(storageKey));
        } catch (error) {
            if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") return null;
            throw error;
        }
    },
    async delete(storageKey) {
        await rm(resolveKey(storageKey), { force: true });
    },
    async list() {
        const root = getRoot();
        let names: string[];
        try {
            names = await readdir(root);
        } catch (error) {
            if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") return [];
            throw error;
        }
        const entries = await Promise.all(names.filter((name) => KEY_PATTERN.test(name)).map(async (storageKey) => {
            const details = await stat(resolveKey(storageKey));
            return { storageKey, lastModified: details.mtime };
        }));
        return entries;
    },
};
