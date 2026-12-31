import type { NextFunction, Request, Response } from "express";
import { adminListProductsQuerySchema } from "./product.schemas.js";
import type { listProducts } from "../../application/use-cases/list-products.js";

type ListProducts = ReturnType<typeof listProducts>;

export function createAdminProductController(list: ListProducts) {
    return {
        list: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
            try {
                const parsed = adminListProductsQuerySchema.safeParse(req.query);
                if (!parsed.success) {
                    res.status(400).json({
                        error: {
                            code: "VALIDATION_ERROR",
                            details: parsed.error.flatten().fieldErrors,
                        },
                    });
                    return;
                }

                const result = await list(parsed.data);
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
    };
}
