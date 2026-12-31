import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";

import type { Product } from "../../../../src/modules/products/domain/entities/product.entity.js";
import type { ProductRepository } from "../../../../src/modules/products/application/ports/product.repository.js";
import { getProductBySlug } from "../../../../src/modules/products/application/use-cases/get-product-by-slug.js";
import { createProductController } from "../../../../src/modules/products/interface/http/product.controller.js";

const product: Product = {
    id: "product-id",
    name: "Wireless Headphones",
    slug: "wireless-headphones",
    description: null,
    price: "1250000",
    stock: 4,
    status: "PUBLISHED",
    isActive: true,
    categoryId: "category-id",
    images: [],
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
};

function setup() {
    const repository = { findBySlug: vi.fn() } as unknown as ProductRepository;
    const controller = createProductController(
        vi.fn() as never,
        vi.fn() as never,
        getProductBySlug(repository),
        vi.fn() as never,
        vi.fn() as never,
        vi.fn() as never,
    );
    const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
    const next = vi.fn() as unknown as NextFunction;
    return { repository, controller, res, next };
}

describe("product slug detail controller", () => {
    it("returns the existing public product response envelope for a published active match", async () => {
        const { repository, controller, res, next } = setup();
        vi.mocked(repository.findBySlug).mockResolvedValue(product);

        await controller.getBySlug(
            { params: { slug: product.slug } } as unknown as Request,
            res,
            next,
        );

        expect(repository.findBySlug).toHaveBeenCalledWith(product.slug);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ data: product });
        expect(next).not.toHaveBeenCalled();
    });

    it.each([
        ["draft", { ...product, status: "DRAFT" as const }],
        ["inactive", { ...product, isActive: false }],
    ])("hides an %s product", async (_label, hiddenProduct) => {
        const { repository, controller, res } = setup();
        vi.mocked(repository.findBySlug).mockResolvedValue(hiddenProduct);

        await controller.getBySlug(
            { params: { slug: product.slug } } as unknown as Request,
            res,
            vi.fn() as unknown as NextFunction,
        );

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: { code: "PRODUCT_NOT_FOUND" } });
    });

    it("returns the standard not-found response for an unknown slug", async () => {
        const { repository, controller, res } = setup();
        vi.mocked(repository.findBySlug).mockResolvedValue(null);

        await controller.getBySlug(
            { params: { slug: "not-found" } } as unknown as Request,
            res,
            vi.fn() as unknown as NextFunction,
        );

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: { code: "PRODUCT_NOT_FOUND" } });
    });
});
