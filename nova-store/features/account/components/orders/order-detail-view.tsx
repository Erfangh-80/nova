"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, MapPin, Package, ReceiptText, XCircle } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductImageView } from "@/features/products/components/product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
import { orderProgress, orderStatusClass, orderStatusLabel } from "@/features/orders/order-status";

function dateLabel(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.valueOf())
        ? value
        : new Intl.DateTimeFormat("fa-IR", { dateStyle: "long", timeStyle: "short" }).format(date);
}

function StatusBadge({ status }: { status: ApiSchemas["OrderStatus"] }) {
    return <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-bold ${orderStatusClass[status]}`}>{orderStatusLabel[status]}</span>;
}

export function OrderDetailView({ orderId }: { orderId: string }) {
    const queryClient = useQueryClient();
    const query = useQuery({
        queryKey: queryKeys.account.order(orderId),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["OrderResponse"]>(`/orders/${encodeURIComponent(orderId)}`)).data.data,
    });
    const cancel = useMutation({
        mutationFn: async () => (await getBrowserApiClient().post<ApiSchemas["OrderResponse"]>(`/orders/${encodeURIComponent(orderId)}/cancel`)).data.data,
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.account.orders() }),
                queryClient.invalidateQueries({ queryKey: queryKeys.account.order(orderId) }),
            ]);
        },
    });

    if (query.isPending) return <p role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#171923]">در حال دریافت جزئیات سفارش...</p>;
    if (query.isError) return <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#171923]"><Link href="/account/orders" className="inline-flex items-center gap-2 text-sm"><ArrowRight size={16} aria-hidden="true" />بازگشت به سفارش‌ها</Link><p role="alert" className="text-sm text-rose-600">دریافت سفارش ناموفق بود یا این سفارش برای حساب شما در دسترس نیست.</p><button type="button" onClick={() => void query.refetch()} className="text-sm underline">تلاش دوباره</button></div>;

    const order = query.data;
    const activeProgressIndex = order.status === "CANCELLED" ? -1 : orderProgress.indexOf(order.status);
    return (
        <div className="space-y-5">
            <Link href="/account/orders" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-500 hover:text-rose-600"><ArrowRight size={16} aria-hidden="true" />بازگشت به سفارش‌ها</Link>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-sm text-slate-500">شماره سفارش</p>
                        <h1 dir="ltr" className="mt-1 break-all text-left text-xl font-extrabold sm:text-2xl">{order.orderNumber}</h1>
                        <p className="mt-2 text-sm text-slate-500">ثبت‌شده در {dateLabel(order.createdAt)}</p>
                    </div>
                    <StatusBadge status={order.status} />
                </div>
                {order.status === "CANCELLED" ? (
                    <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-800 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300">
                        <XCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                        سفارش لغو شده است. جزئیات مراحل قبلی در سامانه ثبت نمی‌شود.
                    </div>
                ) : (
                    <div className="mt-6" aria-label="پیشرفت وضعیت جاری سفارش">
                        <ol className="grid grid-cols-5 gap-1">
                            {orderProgress.map((status, index) => {
                                const passed = index <= activeProgressIndex;
                                return <li key={status} className="min-w-0 text-center">
                                    <span className={`mx-auto flex size-8 items-center justify-center rounded-full border text-xs font-bold ${passed ? "border-rose-500 bg-rose-500 text-white" : "border-slate-200 bg-white text-slate-400 dark:border-white/15 dark:bg-transparent"}`} aria-current={index === activeProgressIndex ? "step" : undefined}>{passed && index < activeProgressIndex ? <Check aria-hidden="true" size={15} /> : (index + 1).toLocaleString("fa-IR")}</span>
                                    <span className={`mt-2 block break-words text-[10px] leading-4 sm:text-xs ${index === activeProgressIndex ? "font-bold text-rose-600 dark:text-rose-300" : "text-slate-500"}`}>{orderStatusLabel[status]}</span>
                                </li>;
                            })}
                        </ol>
                        <p className="mt-3 text-xs text-slate-500">این نوار فقط وضعیت فعلی و ترتیب چرخهٔ پشتیبانی‌شده را نشان می‌دهد؛ تاریخچهٔ رویدادها در دسترس نیست.</p>
                    </div>
                )}
                {order.status === "PENDING" && <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.07]"><button type="button" disabled={cancel.isPending} onClick={() => { if (window.confirm("سفارش در انتظار لغو شود؟")) cancel.mutate(); }} className="min-h-10 rounded-xl border border-rose-200 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50 dark:border-rose-400/20 dark:text-rose-300 dark:hover:bg-rose-500/10">{cancel.isPending ? "در حال لغو..." : "لغو سفارش"}</button></div>}
                {cancel.isError && <p role="alert" className="mt-3 text-sm text-rose-600">لغو سفارش انجام نشد؛ وضعیت را دوباره بررسی و تلاش کنید.</p>}
                {cancel.isSuccess && <p role="status" className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">سفارش با وضعیت «لغو شده» به‌روزرسانی شد.</p>}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#171923]">
                <header className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 dark:border-white/[0.07]"><Package size={18} className="text-rose-500" /><h2 className="font-bold">محصولات سفارش</h2></header>
                <div className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                    {order.items.map(item => <article key={item.id} className="flex min-w-0 flex-wrap items-center gap-3 p-4 sm:gap-4 sm:p-5">
                        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-slate-50 dark:bg-white/[0.035] sm:size-[72px]"><ProductImageView image={primaryProductImage(item.images)} productName={item.productName} sizes="72px" /></div>
                        <div className="min-w-0 flex-1"><h3 className="break-words font-semibold leading-6">{item.productName}</h3><p className="mt-1 text-xs leading-5 text-slate-500">تعداد: {item.quantity.toLocaleString("fa-IR")} <span aria-hidden="true">·</span> قیمت هر عدد: {formatPrice(item.unitPrice)} تومان</p></div>
                        <strong className="mr-auto shrink-0 text-sm tabular-nums">{formatPrice(item.lineTotal)} <span className="text-xs font-normal text-slate-500">تومان</span></strong>
                    </article>)}
                </div>
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
                    <h2 className="flex items-center gap-2 font-bold"><MapPin size={18} className="text-rose-500" />اطلاعات تحویل</h2>
                    <dl className="mt-4 grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                        <div><dt className="text-xs text-slate-500">گیرنده</dt><dd className="mt-1 break-words font-medium">{order.address.receiverName}</dd></div>
                        <div><dt className="text-xs text-slate-500">شماره تماس</dt><dd dir="ltr" className="mt-1 text-right font-medium">{order.address.receiverPhone}</dd></div>
                        <div><dt className="text-xs text-slate-500">استان و شهر</dt><dd className="mt-1 break-words font-medium">{order.address.province}، {order.address.city}</dd></div>
                        <div><dt className="text-xs text-slate-500">کد پستی</dt><dd dir="ltr" className="mt-1 text-right font-medium">{order.address.postalCode}</dd></div>
                        <div className="sm:col-span-2"><dt className="text-xs text-slate-500">نشانی کامل</dt><dd className="mt-1 break-words leading-7">{order.address.address}</dd></div>
                        {(order.address.plaque || order.address.unit) && <div className="sm:col-span-2"><dt className="text-xs text-slate-500">جزئیات نشانی</dt><dd className="mt-1">{[order.address.plaque && `پلاک ${order.address.plaque}`, order.address.unit && `واحد ${order.address.unit}`].filter(Boolean).join("، ")}</dd></div>}
                    </dl>
                </section>

                <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
                    <h2 className="flex items-center gap-2 font-bold"><ReceiptText size={18} className="text-rose-500" />خلاصهٔ مبلغ</h2>
                    <dl className="mt-4 space-y-3 text-sm">
                        <div className="flex justify-between gap-4"><dt className="text-slate-500">جمع کالاها</dt><dd className="font-medium tabular-nums">{formatPrice(order.subtotal)} تومان</dd></div>
                        <div className="flex justify-between gap-4"><dt className="text-slate-500">هزینهٔ ارسال</dt><dd className="font-medium tabular-nums">{formatPrice(order.shippingCost)} تومان</dd></div>
                        <div className="flex justify-between gap-4 border-t border-slate-100 pt-4 text-base dark:border-white/[0.07]"><dt className="font-bold">مبلغ نهایی</dt><dd className="font-extrabold tabular-nums">{formatPrice(order.total)} تومان</dd></div>
                    </dl>
                    <p className="mt-4 text-xs leading-5 text-slate-500">وضعیت پرداخت در اطلاعات API موجود نیست؛ این صفحه پرداخت آنلاین را نشان نمی‌دهد.</p>
                </section>
            </div>
        </div>
    );
}
