import { z } from "zod";

export const updateOrderStatusSchema = z.object({
    status: z.enum([
        "CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
    ]),
}).strict();

export const adminOrderIdSchema = z.object({
    orderId: z.string().uuid(),
}).strict();

export const adminOrderListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(100).optional(),
    status: z.enum([
        "PENDING",
        "CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
    ]).optional(),
}).strict();
