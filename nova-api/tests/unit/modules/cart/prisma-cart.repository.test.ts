import { describe, expect, it, vi } from "vitest";

import { PrismaCartRepository } from "../../../../src/modules/cart/infrastructure/persistence/prisma-cart.repository.js";

describe("PrismaCartRepository cart item ordering", () => {
    it("requests cart items in first-added order with an id tie-breaker", async () => {
        const findUnique = vi.fn().mockResolvedValue(null);
        const repository = new PrismaCartRepository({
            cart: { findUnique },
        } as never);

        await repository.getCart("user-id");

        expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({
            where: { userId: "user-id" },
            include: expect.objectContaining({
                items: expect.objectContaining({
                    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                }),
            }),
        }));
    });
});
