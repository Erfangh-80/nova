import { describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";
import { createAdminProductController } from "../../../../src/modules/products/interface/http/admin-product.controller.js";

const categoryId = "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e";

function responseMock() {
    const response = {
        status: vi.fn(),
        json: vi.fn(),
    };
    response.status.mockReturnValue(response);
    return response;
}

describe("admin product list controller", () => {
    it("passes optional filters, pagination, search and sort to the repository use case", async () => {
        const list = vi.fn().mockResolvedValue({
            items: [{ id: "product-1" }],
            page: 2,
            limit: 5,
            total: 6,
            totalPages: 2,
        });
        const controller = createAdminProductController(list);
        const res = responseMock();
        const next = vi.fn();

        await controller.list(
            { query: { page: "2", limit: "5", search: "  desk  ", categoryId, sort: "price_asc", status: "DRAFT", isActive: "false" } } as unknown as Request,
            res as unknown as Response,
            next,
        );

        expect(list).toHaveBeenCalledWith({
            page: 2,
            limit: 5,
            search: "desk",
            categoryId,
            sort: "price_asc",
            status: "DRAFT",
            isActive: false,
        });
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            data: [{ id: "product-1" }],
            meta: { page: 2, limit: 5, total: 6, totalPages: 2 },
        });
        expect(next).not.toHaveBeenCalled();
    });

    it("omits publication and active-state filters by default", async () => {
        const list = vi.fn().mockResolvedValue({ items: [], page: 1, limit: 20, total: 0, totalPages: 0 });
        const controller = createAdminProductController(list);
        const res = responseMock();

        await controller.list(
            { query: {} } as unknown as Request,
            res as unknown as Response,
            vi.fn(),
        );

        expect(list).toHaveBeenCalledWith({ page: 1, limit: 20, sort: "newest" });
    });

    it("rejects invalid filters before querying", async () => {
        const list = vi.fn();
        const controller = createAdminProductController(list);
        const res = responseMock();

        await controller.list(
            { query: { status: "ARCHIVED", isActive: "sometimes" } } as unknown as Request,
            res as unknown as Response,
            vi.fn(),
        );

        expect(list).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.objectContaining({ code: "VALIDATION_ERROR" }) }));
    });
});
