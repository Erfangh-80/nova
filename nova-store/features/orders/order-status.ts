import type { ApiSchemas } from "@/lib/api/types";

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
    PENDING: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300",
    CONFIRMED: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-400/20 dark:bg-sky-500/10 dark:text-sky-300",
    PROCESSING: "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-400/20 dark:bg-violet-500/10 dark:text-violet-300",
    SHIPPED: "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300",
    DELIVERED: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300",
    CANCELLED: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300",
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
