import type {
    NextFunction,
    Request,
    Response,
} from "express";

import {
    createProductSchema,
    listProductsQuerySchema,
    updateProductSchema,
} from "./product.schemas.js";

import { createProduct } from "../../application/use-cases/create-product.js";
import { getProduct } from "../../application/use-cases/get-product.js";
import { getProductBySlug } from "../../application/use-cases/get-product-by-slug.js";
import { listProducts } from "../../application/use-cases/list-products.js";
import { updateProduct } from "../../application/use-cases/update-product.js";
import { deleteProduct } from "../../application/use-cases/delete-product.js";
import type { ProductImageStorage } from "../../../product-image/application/ports/product-image-storage.js";
import { filesystemProductImageStorage } from "../../../product-image/infrastructure/storage/filesystem-product-image-storage.js";
import { processProductImage, ProductImageValidationError } from "../../../product-image/application/services/process-product-image.js";
import type { ProductImageCreateData } from "../../application/ports/product.repository.js";

function getRouteParam(value: string | string[] | undefined): string {
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return value[0] ?? "";
    return "";
}

export function createProductController(
    create: ReturnType<typeof createProduct>,
    get: ReturnType<typeof getProduct>,
    getBySlug: ReturnType<typeof getProductBySlug>,
    list: ReturnType<typeof listProducts>,
    update: ReturnType<typeof updateProduct>,
    remove: ReturnType<typeof deleteProduct>,
    imageStorage: ProductImageStorage = filesystemProductImageStorage,
) {
    return {
        create: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ): Promise<void> => {
            try {
                const isMultipart = req.is("multipart/form-data");
                let productBody: unknown = req.body;
                const uploadedFiles = (req.files ?? []) as Express.Multer.File[];
                let altTexts: unknown[] = [];
                let primaryIndex = 0;
                if (isMultipart) {
                    try {
                        productBody = JSON.parse(String(req.body.product ?? "")) as unknown;
                        altTexts = req.body.altTexts ? JSON.parse(String(req.body.altTexts)) as unknown[] : [];
                        primaryIndex = req.body.primaryIndex === undefined ? 0 : Number(req.body.primaryIndex);
                    } catch {
                        res.status(400).json({ error: { code: "INVALID_MULTIPART_FIELDS" } });
                        return;
                    }
                    if (!Array.isArray(altTexts) || altTexts.length > uploadedFiles.length || altTexts.some((value) => typeof value !== "string" || value.length > 500) || !Number.isInteger(primaryIndex) || (uploadedFiles.length > 0 && (primaryIndex < 0 || primaryIndex >= uploadedFiles.length)) || (uploadedFiles.length === 0 && primaryIndex !== 0)) {
                        res.status(400).json({ error: { code: "INVALID_MULTIPART_FIELDS" } });
                        return;
                    }
                }

                const parsed = createProductSchema.safeParse(productBody);
                if (!parsed.success) {
                    res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten().fieldErrors } });
                    return;
                }

                const storedKeys: string[] = [];
                try {
                    const imageRows: ProductImageCreateData[] = [];
                    for (const [index, file] of uploadedFiles.entries()) {
                        const processed = await processProductImage(file.buffer, file.mimetype);
                        const stored = await imageStorage.write(processed.bytes);
                        storedKeys.push(stored.storageKey);
                        const altText = altTexts[index];
                        imageRows.push({
                            storageKey: stored.storageKey,
                            altText: typeof altText === "string" ? altText.slice(0, 500) : null,
                            sortOrder: index,
                            isPrimary: index === primaryIndex,
                            width: processed.width,
                            height: processed.height,
                            mimeType: "image/webp",
                        });
                    }
                    const result = await create(parsed.data, imageRows);
                    if (!result.success) {
                        await Promise.all(storedKeys.map((key) => imageStorage.delete(key).catch(() => undefined)));
                        const status = result.reason === "CATEGORY_NOT_FOUND" ? 404 : result.reason === "SLUG_ALREADY_EXISTS" ? 409 : 400;
                        res.status(status).json({ error: { code: result.reason } });
                        return;
                    }
                    res.status(201).json({ data: result.product });
                } catch (error) {
                    await Promise.all(storedKeys.map((key) => imageStorage.delete(key).catch(() => undefined)));
                    if (error instanceof ProductImageValidationError) {
                        res.status(400).json({ error: { code: error.code, message: error.message } });
                        return;
                    }
                    throw error;
                }

                return;


            } catch (error) {
                next(error);
            }
        },

        get: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ): Promise<void> => {
            try {
                const result = await get(getRouteParam(req.params.id));

                if (!result.success) {
                    res.status(404).json({
                        error: {
                            code: result.reason,
                        },
                    });
                    return;
                }

                if (
                    result.product.status !== "PUBLISHED" ||
                    !result.product.isActive
                ) {
                    res.status(404).json({
                        error: {
                            code: "PRODUCT_NOT_FOUND",
                        },
                    });
                    return;
                }

                res.status(200).json({
                    data: result.product,
                });
            } catch (error) {
                next(error);
            }
        },

        getBySlug: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ): Promise<void> => {
            try {
                const result = await getBySlug(getRouteParam(req.params.slug));

                if (!result.success || result.product.status !== "PUBLISHED" || !result.product.isActive) {
                    res.status(404).json({ error: { code: "PRODUCT_NOT_FOUND" } });
                    return;
                }

                res.status(200).json({ data: result.product });
            } catch (error) {
                next(error);
            }
        },

        list: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ): Promise<void> => {
            try {
                const parsed = listProductsQuerySchema.safeParse(
                    req.query,
                );

                if (!parsed.success) {
                    res.status(400).json({
                        error: {
                            code: "VALIDATION_ERROR",
                            details: parsed.error.flatten().fieldErrors,
                        },
                    });
                    return;
                }

                const query = {
                    ...parsed.data,
                    status: "PUBLISHED" as const,
                    isActive: true,
                };

                const result = await list(query);

                res.status(200).json({
                    data: result.items,

                    meta: {
                        page: result.page,
                        limit: result.limit,
                        total: result.total,
                        totalPages: result.totalPages,
                    },
                    ...(result.priceBounds ? { priceBounds: result.priceBounds } : {}),
                });
            } catch (error) {
                next(error);
            }
        },

        update: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ): Promise<void> => {
            try {
                const parsed = updateProductSchema.safeParse(
                    req.body,
                );

                if (!parsed.success) {
                    res.status(400).json({
                        error: {
                            code: "VALIDATION_ERROR",
                            details: parsed.error.flatten().fieldErrors,
                        },
                    });
                    return;
                }

                const result = await update(
                    getRouteParam(req.params.id),
                    parsed.data,
                );

                if (!result.success) {
                    const status =
                        result.reason === "PRODUCT_NOT_FOUND" ||
                            result.reason === "CATEGORY_NOT_FOUND"
                            ? 404
                            : result.reason === "SLUG_ALREADY_EXISTS"
                                ? 409
                                : 400;

                    res.status(status).json({
                        error: {
                            code: result.reason,
                        },
                    });
                    return;
                }

                res.status(200).json({
                    data: result.product,
                });
            } catch (error) {
                next(error);
            }
        },

        delete: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ): Promise<void> => {
            try {
                const result = await remove(getRouteParam(req.params.id));
                if (!result.success) {
                    res.status(404).json({ error: { code: result.reason } });
                    return;
                }
                await Promise.all(result.storageKeys.map((key) => imageStorage.delete(key).catch((error: unknown) => {
                    console.error("Product image orphan cleanup deferred", { key, error });
                })));
                res.status(200).json({
                    data: {
                        id: getRouteParam(req.params.id),
                        deleted: true,
                        imageIds: result.imageIds,
                    },
                });
            } catch (error) {
                next(error);
            }
        },
    };
}