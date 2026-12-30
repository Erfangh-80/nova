import type { ApiSchemas } from "@/lib/api/types";

export const statusColor = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300",
    pending: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300",
    error: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300",
    neutral: "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300",
} as const;

export const statusTextColor = {
    success: "text-emerald-700 dark:text-emerald-300",
    pending: "text-amber-700 dark:text-amber-300",
    error: "text-rose-700 dark:text-rose-300",
    neutral: "text-slate-600 dark:text-slate-300",
} as const;

export const productAvailabilityColor = {
    available: statusColor.success,
    unavailable: statusColor.error,
} as const;

export function productPublicationColor(status: ApiSchemas["Product"]["status"], active: boolean): string {
    if (!active) return statusColor.error;
    return status === "PUBLISHED" ? statusColor.success : statusColor.pending;
}
