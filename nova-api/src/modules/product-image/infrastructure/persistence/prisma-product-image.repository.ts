import type { PrismaClient } from "../../../../generated/prisma/client.js";
import type { ProductImage as PrismaProductImage } from "../../../../generated/prisma/client.js";
import type { ProductImage } from "../../domain/entities/product-image.entity.js";
import { publicProductImageUrl } from "../../domain/entities/product-image.entity.js";
import type {
    AddProductImageData, AddProductImageResult, DeleteProductImageResult,
    ProductImageRepository, ReorderProductImagesResult, ReplaceProductImageResult,
    UpdateProductImageData, UpdateProductImageResult,
} from "../../application/ports/product-image.repository.js";

function isUniqueConstraintError(error: unknown): boolean {
    return typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === "P2002";
}

function toPublicImage(row: PrismaProductImage): ProductImage {
    return {
        id: row.id,
        productId: row.productId,
        url: publicProductImageUrl(row.id),
        mimeType: "image/webp",
        width: row.width,
        height: row.height,
        altText: row.altText,
        sortOrder: row.sortOrder,
        isPrimary: row.isPrimary,
        createdAt: row.createdAt,
    };
}

export function createPrismaProductImageRepository(prisma: PrismaClient): ProductImageRepository {
    return {
        async add(data: AddProductImageData): Promise<AddProductImageResult> {
            const prior = await prisma.productImage.findUnique({ where: { productId_uploadRequestId: { productId: data.productId, uploadRequestId: data.uploadRequestId } } });
            if (prior) return { success: true, image: toPublicImage(prior), duplicate: true };
            const product = await prisma.product.findUnique({ where: { id: data.productId }, select: { id: true } });
            if (!product) return { success: false, reason: "PRODUCT_NOT_FOUND" };
            try {
                const image = await prisma.$transaction(async (tx) => {
                    const count = await tx.productImage.count({ where: { productId: data.productId } });
                    const makePrimary = data.isPrimary === true || count === 0;
                    if (makePrimary) await tx.productImage.updateMany({ where: { productId: data.productId, isPrimary: true }, data: { isPrimary: false } });
                    return tx.productImage.create({ data: {
                        productId: data.productId, storageKey: data.storageKey,
                        altText: data.altText ?? null, sortOrder: data.sortOrder ?? count,
                        isPrimary: makePrimary, width: data.width, height: data.height,
                        mimeType: "image/webp", uploadRequestId: data.uploadRequestId,
                    } });
                });
                return { success: true, image: toPublicImage(image), duplicate: false };
            } catch (error) {
                if (isUniqueConstraintError(error)) {
                    const replay = await prisma.productImage.findUnique({ where: { productId_uploadRequestId: { productId: data.productId, uploadRequestId: data.uploadRequestId } } });
                    if (replay) return { success: true, image: toPublicImage(replay), duplicate: true };
                }
                throw error;
            }
        },
        async findById(productId, imageId) {
            const row = await prisma.productImage.findFirst({ where: { productId, id: imageId } });
            return row ? toPublicImage(row) : null;
        },
        async findStorageKeyById(imageId) {
            const row = await prisma.productImage.findUnique({ where: { id: imageId }, select: { storageKey: true } });
            return row?.storageKey ?? null;
        },
        async listByProductId(productId) {
            const rows = await prisma.productImage.findMany({ where: { productId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] });
            return rows.map(toPublicImage);
        },
        async update(productId, imageId, data: UpdateProductImageData): Promise<UpdateProductImageResult> {
            const exists = await prisma.productImage.findFirst({ where: { id: imageId, productId }, select: { id: true } });
            if (!exists) return { success: false, reason: "IMAGE_NOT_FOUND" };
            const row = await prisma.productImage.update({ where: { id: imageId }, data });
            return { success: true, image: toPublicImage(row) };
        },
        async replace(productId, imageId, data: AddProductImageData): Promise<ReplaceProductImageResult> {
            return prisma.$transaction(async (tx) => {
                const replay = await tx.productImage.findUnique({ where: { productId_uploadRequestId: { productId, uploadRequestId: data.uploadRequestId } } });
                if (replay) {
                    if (replay.id !== imageId) return { success: false, reason: "IDEMPOTENCY_CONFLICT" } as const;
                    return { success: true, image: toPublicImage(replay), duplicate: true } as const;
                }
                const previous = await tx.productImage.findFirst({ where: { id: imageId, productId } });
                if (!previous) return { success: false, reason: "IMAGE_NOT_FOUND" } as const;
                const row = await tx.productImage.update({ where: { id: imageId }, data: {
                    storageKey: data.storageKey, width: data.width, height: data.height,
                    mimeType: "image/webp", uploadRequestId: data.uploadRequestId,
                    ...(data.altText === undefined ? {} : { altText: data.altText }),
                } });
                return { success: true, image: toPublicImage(row), previousStorageKey: previous.storageKey, duplicate: false } as const;
            });
        },
        async setPrimary(productId, imageId) {
            return prisma.$transaction(async (tx) => {
                const exists = await tx.productImage.findFirst({ where: { id: imageId, productId }, select: { id: true } });
                if (!exists) return { success: false, reason: "IMAGE_NOT_FOUND" } as const;
                await tx.productImage.updateMany({ where: { productId, isPrimary: true }, data: { isPrimary: false } });
                const row = await tx.productImage.update({ where: { id: imageId }, data: { isPrimary: true } });
                return { success: true, image: toPublicImage(row) } as const;
            });
        },
        async reorder(productId, imageIds): Promise<ReorderProductImagesResult> {
            return prisma.$transaction(async (tx) => {
                const current = await tx.productImage.findMany({ where: { productId }, select: { id: true } });
                if (!await tx.product.findUnique({ where: { id: productId }, select: { id: true } })) return { success: false, reason: "PRODUCT_NOT_FOUND" } as const;
                if (current.length !== imageIds.length || new Set(imageIds).size !== imageIds.length || current.some((image) => !imageIds.includes(image.id))) return { success: false, reason: "INVALID_IMAGE_SET" } as const;
                for (const [sortOrder, id] of imageIds.entries()) await tx.productImage.update({ where: { id }, data: { sortOrder } });
                const rows = await tx.productImage.findMany({ where: { productId }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
                return { success: true, images: rows.map(toPublicImage) } as const;
            });
        },
        async delete(productId, imageId): Promise<DeleteProductImageResult> {
            return prisma.$transaction(async (tx) => {
                const existing = await tx.productImage.findFirst({ where: { id: imageId, productId } });
                if (!existing) return { success: false, reason: "IMAGE_NOT_FOUND" } as const;
                await tx.productImage.delete({ where: { id: imageId } });
                if (existing.isPrimary) {
                    const next = await tx.productImage.findFirst({ where: { productId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] });
                    if (next) await tx.productImage.update({ where: { id: next.id }, data: { isPrimary: true } });
                }
                return { success: true, storageKey: existing.storageKey } as const;
            });
        },
    };
}
