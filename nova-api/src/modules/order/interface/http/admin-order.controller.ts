import type {
    NextFunction,
    Request,
    Response,
} from "express";

import type {
    OrderRepository,
} from "../../application/ports/order.repository.js";

import { createGetAdminOrder } from "../../application/use-cases/get-admin-order.js";
import { createListAdminOrders } from "../../application/use-cases/list-admin-orders.js";
import {
    createUpdateOrderStatus,
} from "../../application/use-cases/update-order-status.js";

import {
    adminOrderIdSchema,
    adminOrderListQuerySchema,
    updateOrderStatusSchema,
} from "./admin-order.schemas.js";

export function createAdminOrderController(
    repository: OrderRepository,
) {
    const list = createListAdminOrders(repository);
    const get = createGetAdminOrder(repository);
    const updateStatus = createUpdateOrderStatus(repository);

    return {
        list: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ) => {
            const query = adminOrderListQuerySchema.safeParse(req.query);
            if (!query.success) {
                res.status(400).json({
                    error: {
                        code: "VALIDATION_ERROR",
                        details: query.error.flatten().fieldErrors,
                    },
                });
                return;
            }

            try {
                const result = await list(query.data);
                res.status(200).json({
                    data: result.items,
                    meta: {
                        page: result.page,
                        limit: result.limit,
                        total: result.total,
                        totalPages: result.totalPages,
                    },
                });
            } catch (error) {
                next(error);
            }
        },

        get: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ) => {
            const params = adminOrderIdSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({
                    error: {
                        code: "INVALID_PARAMETER",
                    },
                });
                return;
            }

            try {
                const order = await get(params.data.orderId);
                if (!order) {
                    res.status(404).json({ error: { code: "ORDER_NOT_FOUND" } });
                    return;
                }
                res.status(200).json({ data: order });
            } catch (error) {
                next(error);
            }
        },

        updateStatus: async (
            req: Request,
            res: Response,
            next: NextFunction,
        ) => {
            const params = adminOrderIdSchema.safeParse(req.params);
            const body = updateOrderStatusSchema.safeParse(req.body);

            if (!params.success || !body.success) {
                res.status(400).json({
                    error: {
                        code: "VALIDATION_ERROR",
                        details: {
                            params: params.success
                                ? undefined
                                : params.error.flatten(),
                            body: body.success
                                ? undefined
                                : body.error.flatten(),
                        },
                    },
                });
                return;
            }

            try {
                const result = await updateStatus(
                    params.data.orderId,
                    body.data.status,
                );

                if (!result.success) {
                    const statusCode =
                        result.reason === "ORDER_NOT_FOUND"
                            ? 404
                            : 409;

                    res.status(statusCode).json({
                        error: {
                            code: result.reason,
                        },
                    });
                    return;
                }

                res.status(200).json({
                    data: result.order,
                });
            } catch (error) {
                next(error);
            }
        },
    };
}
