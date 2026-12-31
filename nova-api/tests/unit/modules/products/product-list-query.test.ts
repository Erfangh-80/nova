import { describe, expect, it } from "vitest";

import { listProductsQuerySchema } from "../../../../src/modules/products/interface/http/product.schemas.js";

const firstCategoryId = "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e";
const secondCategoryId = "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f";

describe("public product listing filters", () => {
    it("accepts a legacy categoryId and repeatable one-or-many categoryIds", () => {
        expect(listProductsQuerySchema.parse({ categoryId: firstCategoryId }).categoryId).toBe(firstCategoryId);
        expect(listProductsQuerySchema.parse({ categoryIds: firstCategoryId }).categoryIds).toEqual([firstCategoryId]);
        expect(listProductsQuerySchema.parse({ categoryIds: [firstCategoryId, secondCategoryId] }).categoryIds).toEqual([firstCategoryId, secondCategoryId]);
    });

    it("validates UUIDs, price formats, and min/max ordering", () => {
        expect(listProductsQuerySchema.safeParse({ categoryIds: ["not-a-uuid"] }).success).toBe(false);
        expect(listProductsQuerySchema.safeParse({ minPrice: "1.234" }).success).toBe(false);
        expect(listProductsQuerySchema.safeParse({ minPrice: "200", maxPrice: "100" }).success).toBe(false);
        expect(listProductsQuerySchema.parse({ minPrice: "0", maxPrice: "100.50" })).toMatchObject({ minPrice: "0", maxPrice: "100.50" });
    });

    it("allows explicitly requesting price bounds without changing filter validation", () => {
        expect(listProductsQuerySchema.parse({ includePriceBounds: "true" }).includePriceBounds).toBe(true);
        expect(listProductsQuerySchema.parse({ includePriceBounds: "false" }).includePriceBounds).toBe(false);
        expect(listProductsQuerySchema.safeParse({ includePriceBounds: "yes" }).success).toBe(false);
    });

    it("keeps filters strict so unrecognized listing parameters are rejected", () => {
        expect(listProductsQuerySchema.safeParse({ minPrice: "100", isNew: "true" }).success).toBe(false);
    });
});
