import type { ApiSchemas } from "@/lib/api/types";
import { statusColor } from "@/features/orders/status-colors";

export type OrderStatus = ApiSchemas["OrderStatus"];

export const orderStatusLabel: Record<OrderStatus, string> = {
    PENDING: "در انتظار بررسی",
    CONFIRMED: "تأیید شده",
    PROCESSING: "در حال پردازش",
    SHIPPED: "ارسال شده",
    DELIVERED: "تحویل شده",
    CANCELLED: "لغو شده",
};

export const orderStatusClass: Record<OrderStatus, string> = {
    PENDING: statusColor.pending,
    CONFIRMED: statusColor.success,
    PROCESSING: statusColor.pending,
    SHIPPED: statusColor.success,
    DELIVERED: statusColor.success,
    CANCELLED: statusColor.error,
};

export const orderProgress: readonly Exclude<OrderStatus, "CANCELLED">[] = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
];

export const nextOrderStatus: Partial<Record<OrderStatus, ApiSchemas["UpdateOrderStatusRequest"]["status"]>> = {
    PENDING: "CONFIRMED",
    CONFIRMED: "PROCESSING",
    PROCESSING: "SHIPPED",
    SHIPPED: "DELIVERED",
};
