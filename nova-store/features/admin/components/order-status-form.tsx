"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";

const transitions = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export function OrderStatusForm() {
    const [orderId, setOrderId] = useState("");
    const [status, setStatus] = useState<(typeof transitions)[number]>("CONFIRMED");
    const [message, setMessage] = useState("");
    const mutation = useMutation({
        mutationFn: async () => (await getBrowserApiClient().patch<{ data: ApiSchemas["Order"] }, ApiSchemas["UpdateOrderStatusRequest"]>(`/admin/orders/${encodeURIComponent(orderId)}/status`, { body: { status } })).data,
        onSuccess: response => setMessage(`سفارش ${response.data.orderNumber} به ${response.data.status} تغییر کرد.`),
        onError: error => setMessage(error instanceof Error ? error.message : "تغییر وضعیت انجام نشد."),
    });
    return <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]">
        <h2 className="text-lg font-bold">تغییر وضعیت سفارش</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">API موجود فقط تغییر وضعیت با شناسه دقیق سفارش را می‌پذیرد؛ فهرست سفارش‌های مدیریتی در backend وجود ندارد. فقط انتقال‌های رو به جلو مجازند.</p>
        <form className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]" onSubmit={event => { event.preventDefault(); setMessage(""); mutation.mutate(); }}>
            <label className="sr-only" htmlFor="admin-order-id">شناسه سفارش</label><input id="admin-order-id" required value={orderId} onChange={event => setOrderId(event.target.value)} placeholder="شناسه سفارش (UUID)" className="h-11 rounded-xl border border-slate-200 bg-transparent px-3 text-sm outline-none focus:border-rose-400 dark:border-white/10" />
            <label className="sr-only" htmlFor="admin-order-status">وضعیت جدید</label><select id="admin-order-status" value={status} onChange={event => setStatus(event.target.value as (typeof transitions)[number])} className="h-11 rounded-xl border border-slate-200 bg-transparent px-3 text-sm dark:border-white/10">{transitions.map(value => <option key={value} value={value}>{value}</option>)}</select>
            <button disabled={mutation.isPending} className="h-11 rounded-xl bg-rose-500 px-4 text-sm font-bold text-white disabled:opacity-50">{mutation.isPending ? "در حال ثبت..." : "ثبت تغییر"}</button>
        </form>
        {message && <p role={mutation.isError ? "alert" : "status"} className="mt-3 text-sm">{message}</p>}
    </section>;
}
