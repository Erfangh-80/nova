"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, ExternalLink, Store } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
import { orderStatusClass, orderStatusLabel } from "@/features/orders/order-status";

export function OrderConfirmationView({ orderId }: { orderId: string }) {
    const order = useQuery({
        queryKey: queryKeys.account.order(orderId),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["OrderResponse"]>(`/orders/${encodeURIComponent(orderId)}`)).data.data,
    });

    if (order.isPending) return <p role="status" className="rounded-2xl border p-8 text-center text-sm text-slate-500">در حال دریافت نتیجهٔ ثبت سفارش...</p>;
    if (order.isError) return <div className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-white/10 dark:bg-[#171923]"><p role="alert" className="text-sm text-rose-600">نتیجهٔ سفارش بارگیری نشد. سفارش‌ها را بررسی کنید تا از ثبت درخواست مطمئن شوید.</p><Link href="/account/orders" className="inline-flex min-h-10 items-center rounded-xl border px-4 text-sm font-semibold dark:border-white/10">رفتن به سفارش‌های من</Link></div>;

    const current = order.data;
    return <main className="mx-auto max-w-2xl space-y-5 py-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-white/10 dark:bg-[#171923] sm:p-8">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300"><BadgeCheck aria-hidden="true" size={29} /></span>
            <h1 className="mt-4 text-xl font-extrabold">سفارش در سامانه ثبت شد</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">ثبت سفارش تأیید شده است؛ این مرحله پرداخت آنلاین نیست و وضعیت واقعی سفارش از API دریافت شده است.</p>
            <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 p-4 text-right dark:border-white/10 sm:grid-cols-2">
                <div><p className="text-xs text-slate-500">شماره سفارش</p><p dir="ltr" className="mt-1 break-all text-left font-bold">{current.orderNumber}</p></div>
                <div><p className="text-xs text-slate-500">وضعیت فعلی</p><span className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${orderStatusClass[current.status]}`}>{orderStatusLabel[current.status]}</span></div>
                <div><p className="text-xs text-slate-500">مبلغ نهایی سفارش</p><p className="mt-1 font-bold">{formatPrice(current.total)} تومان</p></div>
                <div><p className="text-xs text-slate-500">تعداد کالا</p><p className="mt-1">{current.items.reduce((sum, item) => sum + item.quantity, 0).toLocaleString("fa-IR")}</p></div>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Link href={`/account/orders/${encodeURIComponent(current.id)}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600"><ExternalLink size={16} />مشاهدهٔ جزئیات سفارش</Link>
                <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold dark:border-white/10"><Store size={16} />بازگشت به فروشگاه</Link>
            </div>
        </section>
    </main>;
}
