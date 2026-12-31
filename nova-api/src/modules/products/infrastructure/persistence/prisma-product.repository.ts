import type { PrismaClient, Product as PrismaProduct } from "../../../../generated/prisma/client.js";
import { Prisma } from "../../../../generated/prisma/client.js";
import type { ProductImage as PrismaProductImage } from "../../../../generated/prisma/client.js";
import type { ProductImage } from "../../../product-image/domain/entities/product-image.entity.js";
import { publicProductImageUrl } from "../../../product-image/domain/entities/product-image.entity.js";
import type {
    CreateProductData, CreateProductResult, DeleteProductResult, ListProductsQuery,
    ListProductsResult, ProductImageCreateData, ProductRepository, UpdateProductData,
    UpdateProductResult,
} from "../../application/ports/product.repository.js";
import type { Product } from "../../domain/entities/product.entity.js";

type ProductWithImages = PrismaProduct & { images: PrismaProductImage[] };

function toPublicImage(row: PrismaProductImage): ProductImage {
    return {
        id: row.id, productId: row.productId, url: publicProductImageUrl(row.id),
        mimeType: "image/webp", width: row.width, height: row.height,
        altText: row.altText, sortOrder: row.sortOrder, isPrimary: row.isPrimary,
        createdAt: row.createdAt,
    };
}

function toProduct(row: ProductWithImages): Product {
    return {
        id: row.id, name: row.name, slug: row.slug, description: row.description,
        price: row.price.toString(), stock: row.stock, status: row.status,
        isActive: row.isActive, categoryId: row.categoryId,
        images: row.images.map(toPublicImage), createdAt: row.createdAt, updatedAt: row.updatedAt,
    };
}

function isPrismaError(error: unknown, code: string): boolean {
    return typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === code;
}

export function createPrismaProductRepository(prisma: PrismaClient): ProductRepository {
    return {
        async create(data: CreateProductData, images: ProductImageCreateData[] = []): Promise<CreateProductResult> {
            try {
                const product = await prisma.product.create({
                    data: {
                        ...data, price: new Prisma.Decimal(data.price),
                        ...(images.length ? { images: { create: images.map((image) => ({ ...image })) } } : {}),
                    },
                    include: { images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] } },
                });
                return { success: true, product: toProduct(product) };
            } catch (error) {
                if (isPrismaError(error, "P2002")) return { success: false, reason: "SLUG_ALREADY_EXISTS" };
                if (isPrismaError(error, "P2003")) return { success: false, reason: "CATEGORY_NOT_FOUND" };
                throw error;
            }
        },
        async findById(id: string): Promise<Product | null> {
            const product = await prisma.product.findUnique({ where: { id }, include: { images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] } } });
            return product ? toProduct(product) : null;
        },
        async findBySlug(slug: string): Promise<Product | null> {
            const product = await prisma.product.findUnique({ where: { slug }, include: { images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] } } });
            return product ? toProduct(product) : null;
        },
        async list(query: ListProductsQuery): Promise<ListProductsResult> {
            const categoryIds = [...new Set([
                ...(query.categoryId ? [query.categoryId] : []),
                ...(query.categoryIds ?? []),
            ])];
            const price = {
                ...(query.minPrice !== undefined ? { gte: new Prisma.Decimal(query.minPrice) } : {}),
                ...(query.maxPrice !== undefined ? { lte: new Prisma.Decimal(query.maxPrice) } : {}),
            };
            const baseWhere: Prisma.ProductWhereInput = {
                ...(categoryIds.length ? { categoryId: { in: categoryIds } } : {}),
                ...(query.status ? { status: query.status } : {}),
                ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
                ...(query.search ? { OR: [{ name: { contains: query.search, mode: "insensitive" } }, { description: { contains: query.search, mode: "insensitive" } }] } : {}),
            };
            const where: Prisma.ProductWhereInput = {
                ...baseWhere,
                ...(query.minPrice !== undefined || query.maxPrice !== undefined ? { price } : {}),
            };
            const orderBy: Prisma.ProductOrderByWithRelationInput = query.sort === "price_asc" ? { price: "asc" } : query.sort === "price_desc" ? { price: "desc" } : { createdAt: "desc" };
            const [rows, total, aggregate] = await Promise.all([
                prisma.product.findMany({ where, orderBy, skip: (query.page - 1) * query.limit, take: query.limit, include: { images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] } } }),
                prisma.product.count({ where }),
                query.includePriceBounds
                    ? prisma.product.aggregate({ where: baseWhere, _min: { price: true }, _max: { price: true } })
                    : Promise.resolve(null),
            ]);
            const minimumPrice = aggregate?._min.price;
            const maximumPrice = aggregate?._max.price;
            const priceBounds = minimumPrice && maximumPrice
                ? { minPrice: minimumPrice.toString(), maxPrice: maximumPrice.toString() }
                : undefined;
            return {
                items: rows.map((row) => toProduct(row)),
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
                ...(priceBounds ? { priceBounds } : {}),
            };
        },
        async update(id: string, data: UpdateProductData): Promise<UpdateProductResult> {
            try {
                const product = await prisma.product.update({
                    where: { id }, data: { ...data, ...(data.price !== undefined ? { price: new Prisma.Decimal(data.price) } : {}) },
                    include: { images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] } },
                });
                return { success: true, product: toProduct(product) };
            } catch (error) {
                if (isPrismaError(error, "P2025")) return { success: false, reason: "PRODUCT_NOT_FOUND" };
                if (isPrismaError(error, "P2002")) return { success: false, reason: "SLUG_ALREADY_EXISTS" };
                if (isPrismaError(error, "P2003")) return { success: false, reason: "CATEGORY_NOT_FOUND" };
                throw error;
            }
        },
        async delete(id: string): Promise<DeleteProductResult> {
            try {
                return await prisma.$transaction(async (tx) => {
                    const product = await tx.product.findUnique({ where: { id }, select: { images: { select: { id: true, storageKey: true } } } });
                    if (!product) return { success: false, reason: "PRODUCT_NOT_FOUND" } as const;
                    await tx.product.delete({ where: { id } });
                    return {
                        success: true,
                        storageKeys: product.images.map((image) => image.storageKey),
                        imageIds: product.images.map((image) => image.id),
                    } as const;
                });
            } catch (error) {
                if (isPrismaError(error, "P2025")) return { success: false, reason: "PRODUCT_NOT_FOUND" };
                throw error;
            }
        },
    };
}
