import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "../../../../src/generated/prisma/client.js";
import { createPrismaFavoriteRepository } from "../../../../src/modules/favorite/infrastructure/persistence/prisma-favorite.repository.js";

const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const favoriteId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const createdAt = new Date("2026-01-01T00:00:00.000Z");

function favoriteRow(images: Array<Record<string, unknown>>) {
    return {
        id: favoriteId,
        userId,
        productId,
        createdAt,
        product: {
            id: productId,
            name: "Camera",
            slug: "camera",
            description: null,
            price: { toString: () => "1250.5" },
            stock: 3,
            status: "PUBLISHED",
            isActive: true,
            categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
            createdAt,
            updatedAt: createdAt,
            images,
        },
    };
}

function repositoryReturning(row: ReturnType<typeof favoriteRow>) {
    const findMany = vi.fn().mockResolvedValue([row]);
    const repository = createPrismaFavoriteRepository({
        favorite: { findMany },
    } as unknown as PrismaClient);
    return { repository, findMany };
}

describe("Prisma favorite repository image mapping", () => {
    it("loads and maps ordered product image metadata without storage keys", async () => {
        const imageId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
        const { repository, findMany } = repositoryReturning(favoriteRow([{
            id: imageId,
            productId,
            storageKey: "private-internal-key.webp",
            mimeType: "image/webp",
            width: 640,
            height: 480,
            altText: "Camera front",
            sortOrder: 0,
            isPrimary: true,
            createdAt,
        }]));

        const [favorite] = await repository.listByUserId(userId);

        expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
            where: { userId },
            include: {
                product: {
                    include: {
                        images: {
                            orderBy: [
                                { sortOrder: "asc" },
                                { createdAt: "asc" },
                                { id: "asc" },
                            ],
                        },
                    },
                },
            },
        }));
        expect(favorite?.product.images).toEqual([{
            id: imageId,
            productId,
            url: `/media/products/${imageId}`,
            mimeType: "image/webp",
            width: 640,
            height: 480,
            altText: "Camera front",
            sortOrder: 0,
            isPrimary: true,
            createdAt,
        }]);
        expect(favorite?.product.images[0]).not.toHaveProperty("storageKey");
    });

    it("maps products without uploaded images to an empty image list", async () => {
        const { repository } = repositoryReturning(favoriteRow([]));

        const [favorite] = await repository.listByUserId(userId);

        expect(favorite?.product.images).toEqual([]);
    });
});
