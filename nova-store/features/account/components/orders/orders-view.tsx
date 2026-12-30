"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowUpLeft, ClipboardList, Eye } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
import { orderStatusClass, orderStatusLabel } from "@/features/orders/order-status";
import type { ApiSchemas } from "@/lib/api/types";

function orderDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.valueOf())
        ? value
        : new Intl.DateTimeFormat("fa-IR", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(date);
}

function itemCount(order: ApiSchemas["Order"]) {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

function StatusBadge({ status }: { status: ApiSchemas["OrderStatus"] }) {
    return <span className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${orderStatusClass[status]}`}>{orderStatusLabel[status]}</span>;
}

export function OrdersView() {
    const query = useQuery({
        queryKey: queryKeys.account.orders(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["OrderListResponse"]>("/orders")).data.data,
    });

    if (query.isPending) {
        return <p role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#171923]">در حال دریافت سفارش‌ها...</p>;
    }
    if (query.isError) {
        return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#171923]"><p role="alert" className="text-sm text-rose-600">دریافت سفارش‌ها ناموفق بود.</p><button type="button" onClick={() => void query.refetch()} className="mt-3 min-h-10 rounded-lg px-3 text-sm font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400">تلاش دوباره</button></div>;
    }

    const orders = query.data;
    return (
        <div className="space-y-5">
            <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
                <div>
                    <h2 className="text-lg font-extrabold">سفارش‌های من</h2>
                    <p className="mt-1 text-sm text-slate-500">وضعیت و جزئیات سفارش‌های ثبت‌شده</p>
                </div>
                <p className="text-sm text-slate-500">{orders.length.toLocaleString("fa-IR")} سفارش</p>
            </header>

            {orders.length === 0 ? (
                <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-white/15 dark:bg-[#171923]">
                    <ClipboardList aria-hidden="true" className="mx-auto size-8 text-slate-400" />
                    <h3 className="mt-3 font-bold">هنوز سفارشی ندارید</h3>
                    <p className="mt-1 text-sm text-slate-500">سفارش‌های ثبت‌شده از اینجا قابل پیگیری هستند.</p>
                    <Link href="/products" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600">مشاهده محصولات <ArrowUpLeft size={16} /></Link>
                </section>
            ) : (
                <>
                    <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#171923] md:block">
                        <table className="w-full table-fixed border-collapse text-right text-sm">
                            <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-white/[0.035] dark:text-slate-400">
                                <tr>
                                    <th scope="col" className="w-[23%] border-b border-l border-slate-200 px-4 py-4 font-semibold dark:border-white/10">شماره سفارش</th>
                                    <th scope="col" className="w-[22%] border-b border-l border-slate-200 px-4 py-4 font-semibold dark:border-white/10">تاریخ ثبت</th>
                                    <th scope="col" className="w-[12%] border-b border-l border-slate-200 px-4 py-4 font-semibold dark:border-white/10">تعداد کالا</th>
                                    <th scope="col" className="w-[17%] border-b border-l border-slate-200 px-4 py-4 font-semibold dark:border-white/10">مبلغ کل</th>
                                    <th scope="col" className="w-[16%] border-b border-l border-slate-200 px-4 py-4 font-semibold dark:border-white/10">وضعیت</th>
                                    <th scope="col" className="w-[10%] border-b border-slate-200 px-4 py-4 font-semibold dark:border-white/10">جزئیات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map(order => <tr key={order.id} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                                    <td className="border-b border-l border-slate-100 px-4 py-4 dark:border-white/[0.07]"><span dir="ltr" className="block break-all text-left font-semibold tabular-nums">{order.orderNumber}</span></td>
                                    <td className="border-b border-l border-slate-100 px-4 py-4 text-slate-600 dark:border-white/[0.07] dark:text-slate-300">{orderDate(order.createdAt)}</td>
                                    <td className="border-b border-l border-slate-100 px-4 py-4 tabular-nums dark:border-white/[0.07]">{itemCount(order).toLocaleString("fa-IR")}</td>
                                    <td className="border-b border-l border-slate-100 px-4 py-4 font-semibold tabular-nums dark:border-white/[0.07]">{formatPrice(order.total)} <span className="text-xs font-normal text-slate-500">تومان</span></td>
                                    <td className="border-b border-l border-slate-100 px-4 py-4 dark:border-white/[0.07]"><StatusBadge status={order.status} /></td>
                                    <td className="border-b border-slate-100 px-4 py-4 dark:border-white/[0.07]"><Link href={`/account/orders/${encodeURIComponent(order.id)}`} title="مشاهده" aria-label="مشاهده" className="inline-flex size-10 items-center justify-center rounded-lg border border-slate-200 hover:border-rose-300 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:border-white/10"><Eye aria-hidden="true" size={17} /></Link></td>
                                </tr>)}
                            </tbody>
                        </table>
                    </div>

                    <section aria-label="فهرست موبایلی سفارش‌ها" className="space-y-3 md:hidden">
                        {orders.map(order => <article key={order.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923]">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0"><p className="text-xs text-slate-500">شماره سفارش</p><p dir="ltr" className="mt-1 break-all text-left text-sm font-bold">{order.orderNumber}</p></div>
                                <StatusBadge status={order.status} />
                            </div>
                            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm dark:border-white/[0.07]">
                                <div><p className="text-xs text-slate-500">تاریخ</p><p className="mt-1 text-xs leading-5">{orderDate(order.createdAt)}</p></div>
                                <div><p className="text-xs text-slate-500">تعداد کالا</p><p className="mt-1">{itemCount(order).toLocaleString("fa-IR")}</p></div>
                                <div><p className="text-xs text-slate-500">مبلغ کل</p><p className="mt-1 font-bold">{formatPrice(order.total)} تومان</p></div>
                                <Link href={`/account/orders/${encodeURIComponent(order.id)}`} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold dark:border-white/10">مشاهده جزئیات</Link>
                            </div>
                        </article>)}
                    </section>
                    <p className="text-center text-xs text-slate-500">همهٔ {orders.length.toLocaleString("fa-IR")} سفارش بارگیری شد.</p>
                </>
            )}
        </div>
    );
}
