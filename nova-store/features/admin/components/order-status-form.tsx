"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { BadgeCheck, ChevronDown, CircleAlert, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AdminFormField, adminControlClass } from "@/features/admin/components/admin-form-field";
import { applyApiFieldErrors, getAdminSubmissionError } from "@/features/admin/form-errors";
import { orderStatusFormSchema, type OrderStatusFormValues } from "@/features/admin/schemas";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";

const defaultValues: OrderStatusFormValues = { orderId: "", status: "CONFIRMED" };

export function OrderStatusForm() {
    const submissionLocked = useRef(false);
    const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
    const form = useForm<OrderStatusFormValues>({ resolver: zodResolver(orderStatusFormSchema), defaultValues, mode: "onSubmit" });
    const mutation = useMutation({
        mutationFn: async ({ orderId, status }: OrderStatusFormValues) => (await getBrowserApiClient().patch<{ data: ApiSchemas["Order"] }, ApiSchemas["UpdateOrderStatusRequest"]>(`/admin/orders/${encodeURIComponent(orderId)}/status`, { body: { status } })).data,
    });

    async function submit(values: OrderStatusFormValues) {
        if (submissionLocked.current) return;
        submissionLocked.current = true;
        setFeedback(null);
        try {
            const response = await mutation.mutateAsync(values);
            setFeedback({ kind: "success", message: `سفارش ${response.data.orderNumber} به ${response.data.status} تغییر کرد.` });
        } catch (error) {
            const hasFieldErrors = applyApiFieldErrors(error, form.setError);
            setFeedback(hasFieldErrors ? null : { kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            submissionLocked.current = false;
        }
    }

    const { register, handleSubmit, formState: { errors, isSubmitting } } = form;
    const pending = isSubmitting || mutation.isPending;
    return <Card className="max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923] sm:p-6">
        <CardHeader className="p-0"><div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><BadgeCheck aria-hidden="true" className="size-5" /></span><div><CardTitle className="text-lg font-extrabold">تغییر وضعیت سفارش</CardTitle><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">API موجود فقط تغییر وضعیت با شناسه دقیق سفارش را می‌پذیرد؛ فهرست سفارش‌های مدیریتی در backend وجود ندارد. فقط انتقال‌های رو به جلو مجازند.</p></div></div></CardHeader>
        <CardContent className="p-0"><form noValidate onSubmit={(event) => { void handleSubmit(submit)(event); }} className="mt-5 space-y-4"><div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.55fr)]">
            <AdminFormField id="admin-order-id" label="شناسه سفارش" error={errors.orderId?.message}><Input id="admin-order-id" dir="ltr" placeholder="UUID سفارش" aria-invalid={Boolean(errors.orderId)} aria-describedby={errors.orderId ? "admin-order-id-error" : undefined} className={`${adminControlClass(Boolean(errors.orderId))} text-left`} {...register("orderId")} /></AdminFormField>
            <AdminFormField id="admin-order-status" label="وضعیت جدید" error={errors.status?.message}><span className="relative block"><select id="admin-order-status" aria-invalid={Boolean(errors.status)} aria-describedby={errors.status ? "admin-order-status-error" : undefined} className={`${adminControlClass(Boolean(errors.status))} appearance-none pl-10`} {...register("status")}><option value="CONFIRMED">تأیید شده</option><option value="PROCESSING">در حال پردازش</option><option value="SHIPPED">ارسال شده</option><option value="DELIVERED">تحویل شده</option></select><ChevronDown aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /></span></AdminFormField>
        </div>{feedback ? <p role={feedback.kind === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm leading-6 ${feedback.kind === "error" ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300" : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300"}`}>{feedback.kind === "error" ? <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : <BadgeCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}{feedback.message}</p> : null}<Button type="submit" disabled={pending} className="h-11 gap-2 rounded-xl bg-rose-500 px-5 text-sm font-semibold text-white hover:bg-rose-600">{pending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <BadgeCheck aria-hidden="true" className="size-4" />}{pending ? "در حال ثبت..." : "ثبت تغییر وضعیت"}</Button></form></CardContent>
    </Card>;
}
