"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
    ArrowLeft,
    ChevronLeft,
    CircleCheck,
    Clock3,
    Heart,
    MapPin,
    Package,
    ShoppingBag,
} from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import { useSession } from "@/features/auth/hooks/use-auth";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
import { productDetailHref } from "@/features/products/utils/product-detail-url";
import { orderStatusClass } from "@/features/orders/order-status";
import type { ApiSchemas } from "@/lib/api/types";

const statusLabel: Record<ApiSchemas["OrderStatus"], string> = {
    PENDING: "در انتظار",
    CONFIRMED: "تأیید شده",
    PROCESSING: "در حال پردازش",
    SHIPPED: "ارسال شده",
    DELIVERED: "تحویل شده",
    CANCELLED: "لغو شده",
};

function money(value: string) {
    return `${formatPrice(value)} تومان`;
}

export function AccountDashboard() {
    const session = useSession();
    const orders = useQuery({
        queryKey: queryKeys.account.orders(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["OrderListResponse"]>("/orders")).data.data,
        enabled: Boolean(session.data),
    });
    const favorites = useQuery({
        queryKey: queryKeys.favorites(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["FavoriteListResponse"]>("/favorites")).data.data,
        enabled: Boolean(session.data),
    });
    const cart = useQuery({
        queryKey: queryKeys.cart(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["CartResponse"]>("/cart")).data.data,
        enabled: Boolean(session.data),
    });

    const latestOrders = orders.data?.slice(0, 2) ?? [];
    const latestFavorites = favorites.data?.slice(0, 3) ?? [];

    return (
        <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {session.isPending ? "در حال بررسی نشست..." : session.data ? `خوش برگشتی، ${session.data.email}` : "برای مشاهده اطلاعات حساب وارد شوید."}
                        </p>
                        <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">حساب کاربری شما</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">وضعیت سفارش‌ها و محصولات موردعلاقه‌ات را اینجا دنبال کن.</p>
                    </div>
                    <Link href="/products" className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600 sm:self-auto">
                        ادامه خرید <ArrowLeft size={16} />
                    </Link>
                </div>
                {session.isError && <p role="alert" className="mt-3 text-sm text-rose-600">دریافت نشست ناموفق بود. صفحه را تازه‌سازی یا دوباره وارد شوید.</p>}
            </section>

            <section className="grid grid-cols-2 gap-3 xl:grid-cols-3" aria-label="خلاصه حساب">
                <SummaryCard label="سفارش‌ها" value={orders.data?.length} loading={orders.isPending} failed={orders.isError} icon={<Package size={19} />} />
                <SummaryCard label="اقلام سبد خرید" value={cart.data?.totalQuantity} loading={cart.isPending} failed={cart.isError} icon={<ShoppingBag size={19} />} />
                <SummaryCard label="علاقه‌مندی‌ها" value={favorites.data?.length} loading={favorites.isPending} failed={favorites.isError} icon={<Heart size={19} />} />
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="mb-5 flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 font-extrabold"><span className="h-2 w-2 rounded-full bg-rose-500" /> آخرین علاقه‌مندی‌ها</h3>
                    <Link href="/account/wishlist" className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500">مشاهده همه <ChevronLeft size={15} /></Link>
                </div>
                {favorites.isPending ? <p role="status" className="text-sm text-slate-500">در حال دریافت علاقه‌مندی‌ها...</p>
                    : favorites.isError ? <p role="alert" className="text-sm text-rose-600">دریافت علاقه‌مندی‌ها ناموفق بود.</p>
                    : latestFavorites.length ? <div className="space-y-3">{latestFavorites.map((favorite) => { const productHref = productDetailHref(favorite.product.slug); return <article key={favorite.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-white/10"><Heart size={19} className="text-rose-500" /><div className="min-w-0 flex-1">{productHref ? <Link href={productHref} className="font-bold hover:text-rose-500">{favorite.product.name}</Link> : <span className="font-bold">{favorite.product.name}</span>}<p className="mt-1 text-sm text-slate-500">{money(favorite.product.price)}</p></div>{productHref ? <Link href={productHref} className="text-xs text-slate-500">جزئیات <ArrowLeft className="inline" size={14} /></Link> : null}</article>; })}</div>
                    : <p className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-500">هنوز محصولی به علاقه‌مندی‌ها اضافه نشده است.</p>}
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="mb-5 flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 font-extrabold"><span className="h-2 w-2 rounded-full bg-rose-500" /> آخرین سفارش‌ها</h3>
                    <Link href="/account/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500">همه سفارش‌ها <ChevronLeft size={15} /></Link>
                </div>
                {orders.isPending ? <p role="status" className="text-sm text-slate-500">در حال دریافت سفارش‌ها...</p>
                    : orders.isError ? <p role="alert" className="text-sm text-rose-600">دریافت سفارش‌ها ناموفق بود.</p>
                    : latestOrders.length ? <div className="space-y-3">{latestOrders.map((order) => <article key={order.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-white/10"><div className="min-w-0 flex-1"><p className="text-sm font-bold">شماره سفارش: <span dir="ltr" className="inline-block">{order.orderNumber}</span></p><p className="mt-2 text-xs text-slate-400">تاریخ: {new Date(order.createdAt).toLocaleDateString("fa-IR")}</p></div><div className="flex flex-wrap items-center gap-3"><span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ${orderStatusClass[order.status]}`}>{order.status === "DELIVERED" ? <CircleCheck size={14} /> : <Clock3 size={14} />}{statusLabel[order.status]}</span><span className="text-sm font-bold">{money(order.total)}</span><Link href={`/account/orders/${order.id}`} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-500">جزئیات <ChevronLeft size={15} /></Link></div></article>)}</div>
                    : <p className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-500">هنوز سفارشی ثبت نکرده‌اید.</p>}
            </section>

            <section className="grid gap-3 sm:grid-cols-3">
                <QuickLink href="/account/orders" icon={<Package size={19} />} title="پیگیری سفارش" text="وضعیت سفارش‌ها را بررسی کن" />
                <QuickLink href="/account/addresses" icon={<MapPin size={19} />} title="آدرس‌های من" text="آدرس ارسال را مدیریت کن" />
                <QuickLink href="/account/wishlist" icon={<Heart size={19} />} title="علاقه‌مندی‌ها" text="محصولات ذخیره‌شده را ببین" />
            </section>
        </div>
    );
}

function SummaryCard({ label, value, loading, failed, icon }: { label: string; value?: number; loading: boolean; failed: boolean; icon: React.ReactNode }) {
    return <article className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-white/[0.07] dark:bg-[#171923]"><div className="flex items-start justify-between gap-2"><div><p className="text-xs leading-5 text-slate-500 sm:text-sm dark:text-slate-400">{label}</p><p className="mt-3 text-2xl font-extrabold">{loading ? "…" : failed ? "—" : (value ?? 0).toLocaleString("fa-IR")}</p>{failed && <span className="text-xs text-rose-600">دریافت ناموفق</span>}</div><span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-500/10">{icon}</span></div></article>;
}

function QuickLink({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
    return <Link href={href} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-rose-200 dark:border-white/[0.07] dark:bg-[#171923]"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">{icon}</span><span><span className="block text-sm font-bold">{title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{text}</span></span><ChevronLeft size={16} className="mr-auto text-slate-400" /></Link>;
}
