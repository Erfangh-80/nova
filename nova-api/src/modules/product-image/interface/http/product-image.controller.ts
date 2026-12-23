import type { NextFunction, Request, Response } from "express";
import type { ProductImageRepository } from "../../application/ports/product-image.repository.js";
import type { ProductImageStorage } from "../../application/ports/product-image-storage.js";
import { processProductImage, ProductImageValidationError } from "../../application/services/process-product-image.js";
import { filesystemProductImageStorage } from "../../infrastructure/storage/filesystem-product-image-storage.js";
import { addProductImageMetadataSchema, updateProductImageSchema, reorderProductImagesSchema } from "./product-image.schemas.js";

function getParam(value: string | string[] | undefined): string {
    return typeof value === "string" ? value : Array.isArray(value) ? value[0] ?? "" : "";
}
function validId(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function invalidParam(res: Response) {
    return res.status(400).json({ error: { code: "INVALID_PARAMETER" } });
}
function requestId(req: Request): string | null {
    const value = req.header("Idempotency-Key")?.trim();
    return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value) ? value : null;
}
function imageInputError(res: Response, error: unknown) {
    if (error instanceof ProductImageValidationError) {
        const status = error.code === "IMAGE_TOO_LARGE" ? 413 : 400;
        res.status(status).json({ error: { code: error.code, message: error.message } });
        return true;
    }
    return false;
}
export function createProductImageController(
    repository: ProductImageRepository,
    storage: ProductImageStorage = filesystemProductImageStorage,
) {
    return {
        async add(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            if (!validId(productId)) return invalidParam(res);
            if (!req.file) return res.status(400).json({ error: { code: "IMAGE_REQUIRED" } });
            const idempotencyKey = requestId(req);
            if (!idempotencyKey) return res.status(400).json({ error: { code: "IDEMPOTENCY_KEY_REQUIRED" } });
            const metadata = addProductImageMetadataSchema.safeParse(req.body);
            if (!metadata.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: metadata.error.flatten() } });
            let storageKey: string | undefined;
            try {
                const processed = await processProductImage(req.file.buffer, req.file.mimetype);
                storageKey = (await storage.write(processed.bytes)).storageKey;
                const result = await repository.add({
                    productId, storageKey,
                    altText: metadata.data.altText,
                    sortOrder: metadata.data.sortOrder,
                    isPrimary: metadata.data.isPrimary === "true",
                    width: processed.width, height: processed.height, mimeType: "image/webp", uploadRequestId: idempotencyKey,
                });
                if (!result.success) {
                    await storage.delete(storageKey).catch(() => undefined);
                    return res.status(404).json({ error: { code: "PRODUCT_NOT_FOUND" } });
                }
                if (result.duplicate) await storage.delete(storageKey).catch(() => undefined);
                return res.status(result.duplicate ? 200 : 201).json({ data: result.image });
            } catch (error) {
                if (storageKey) await storage.delete(storageKey).catch(() => undefined);
                if (imageInputError(res, error)) return;
                return next(error);
            }
        },
        async list(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            if (!validId(productId)) return invalidParam(res);
            try {
                return res.status(200).json({ data: await repository.listByProductId(productId) });
            } catch (error) { return next(error); }
        },
        async get(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            const imageId = getParam(req.params.imageId);
            if (!validId(productId) || !validId(imageId)) return invalidParam(res);
            try {
                const image = await repository.findById(productId, imageId);
                if (!image) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND" } });
                return res.status(200).json({ data: image });
            } catch (error) { return next(error); }
        },
        async content(req: Request, res: Response, next: NextFunction) {
            const imageId = getParam(req.params.imageId);
            if (!validId(imageId)) return invalidParam(res);
            try {
                const storageKey = await repository.findStorageKeyById(imageId);
                if (!storageKey) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND" } });
                const bytes = await storage.read(storageKey);
                if (!bytes) return res.status(404).json({ error: { code: "IMAGE_FILE_MISSING" } });
                res.set({
                    "Content-Type": "image/webp",
                    "Content-Length": String(bytes.length),
                    "Content-Disposition": "inline",
                    "X-Content-Type-Options": "nosniff",
                    "Cache-Control": "public, max-age=300, stale-while-revalidate=60",
                });
                return res.status(200).send(bytes);
            } catch (error) { return next(error); }
        },
        async update(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            const imageId = getParam(req.params.imageId);
            if (!validId(productId) || !validId(imageId)) return invalidParam(res);
            const parsed = updateProductImageSchema.safeParse(req.body);
            if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
            try {
                const result = await repository.update(productId, imageId, parsed.data);
                if (!result.success) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND" } });
                return res.status(200).json({ data: result.image });
            } catch (error) { return next(error); }
        },
        async replace(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            const imageId = getParam(req.params.imageId);
            if (!validId(productId) || !validId(imageId)) return invalidParam(res);
            if (!req.file) return res.status(400).json({ error: { code: "IMAGE_REQUIRED" } });
            const idempotencyKey = requestId(req);
            if (!idempotencyKey) return res.status(400).json({ error: { code: "IDEMPOTENCY_KEY_REQUIRED" } });
            const metadata = addProductImageMetadataSchema.safeParse(req.body);
            if (!metadata.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: metadata.error.flatten() } });
            let newKey: string | undefined;
            try {
                const processed = await processProductImage(req.file.buffer, req.file.mimetype);
                newKey = (await storage.write(processed.bytes)).storageKey;
                const result = await repository.replace(productId, imageId, {
                    productId, storageKey: newKey, width: processed.width, height: processed.height, mimeType: "image/webp",
                    ...(metadata.data.altText === undefined ? {} : { altText: metadata.data.altText }),
                    sortOrder: 0, isPrimary: false, uploadRequestId: idempotencyKey,
                });
                if (!result.success) {
                    await storage.delete(newKey).catch(() => undefined);
                    return res.status(result.reason === "IMAGE_NOT_FOUND" ? 404 : 409).json({ error: { code: result.reason } });
                }
                if (result.duplicate) {
                    await storage.delete(newKey).catch(() => undefined);
                    return res.status(200).json({ data: result.image });
                }
                if (result.previousStorageKey) await storage.delete(result.previousStorageKey).catch((error: unknown) => console.error("Replaced image orphan cleanup deferred", { error }));
                return res.status(200).json({ data: result.image });
            } catch (error) {
                if (newKey) await storage.delete(newKey).catch(() => undefined);
                if (imageInputError(res, error)) return;
                return next(error);
            }
        },
        async setPrimary(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            const imageId = getParam(req.params.imageId);
            if (!validId(productId) || !validId(imageId)) return invalidParam(res);
            try {
                const result = await repository.setPrimary(productId, imageId);
                if (!result.success) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND" } });
                return res.status(200).json({ data: result.image });
            } catch (error) { return next(error); }
        },
        async reorder(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            if (!validId(productId)) return invalidParam(res);
            const parsed = reorderProductImagesSchema.safeParse(req.body);
            if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
            try {
                const result = await repository.reorder(productId, parsed.data.imageIds);
                if (!result.success) return res.status(result.reason === "PRODUCT_NOT_FOUND" ? 404 : 400).json({ error: { code: result.reason } });
                return res.status(200).json({ data: result.images });
            } catch (error) { return next(error); }
        },
        async delete(req: Request, res: Response, next: NextFunction) {
            const productId = getParam(req.params.productId);
            const imageId = getParam(req.params.imageId);
            if (!validId(productId) || !validId(imageId)) return invalidParam(res);
            try {
                const result = await repository.delete(productId, imageId);
                if (!result.success) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND" } });
                await storage.delete(result.storageKey).catch((error: unknown) => console.error("Deleted image orphan cleanup deferred", { error }));
                return res.status(200).json({ data: { id: imageId, deleted: true } });
            } catch (error) { return next(error); }
        },
    };
}
