"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductImageView } from "@/features/products/components/product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { useFavorites } from "@/features/account/hooks/use-favorites";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
import { productDetailHref } from "@/features/products/utils/product-detail-url";
import { statusTextColor } from "@/features/orders/status-colors";

const actionClass = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-wait disabled:opacity-50";

function formatAddedDate(value: string) {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

function availability(product: ApiSchemas["Product"]) {
    if (product.stock < 1) return { available: false, label: "ناموجود", className: statusTextColor.error };
    if (!product.isActive || product.status !== "PUBLISHED") return { available: false, label: "در دسترس نیست", className: statusTextColor.error };
    return { available: true, label: "موجود", className: statusTextColor.success };
}

export function WishlistView() {
    const queryClient = useQueryClient();
    const favorites = useFavorites();
    const [addedProductId, setAddedProductId] = useState<string | null>(null);

    const remove = useMutation({
        mutationFn: (productId: string) => getBrowserApiClient().delete(`/favorites/${encodeURIComponent(productId)}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.favorites() }),
    });
    const addCart = useMutation({
        mutationFn: (productId: string) => getBrowserApiClient().post<ApiSchemas["CartResponse"], ApiSchemas["AddCartItemRequest"]>("/cart/items", { body: { productId, quantity: 1 } }),
        onSuccess: async (_response, productId) => {
            setAddedProductId(productId);
            await queryClient.invalidateQueries({ queryKey: queryKeys.cart() });
        },
    });

    if (favorites.isPending) return <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#171923]">در حال دریافت فهرست علاقه‌مندی‌ها...</p>;
    if (favorites.isError) {
        return (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-white/10 dark:bg-[#171923]">
                <p role="alert" className="text-sm text-rose-600">دریافت فهرست علاقه‌مندی‌ها ناموفق بود.</p>
                <button type="button" onClick={() => void favorites.refetch()} className="mt-3 min-h-10 rounded-lg px-3 text-sm font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400">تلاش دوباره</button>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923] sm:p-5">
                <div>
                    <h2 className="text-lg font-extrabold">علاقه‌مندی‌های من</h2>
                    <p className="mt-1 text-sm text-slate-500">{favorites.data.length.toLocaleString("fa-IR")} محصول</p>
                </div>
                <Link href="/products" className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-rose-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:hover:bg-rose-500/10">مشاهده محصولات</Link>
            </section>

            {favorites.data.length === 0 ? (
                <section className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-white/15">
                    <Heart aria-hidden="true" className="mx-auto size-8 text-slate-300" />
                    <p className="mt-3 font-bold">فهرست علاقه‌مندی‌ها خالی است</p>
                    <Link href="/products" className="mt-3 inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-rose-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:hover:bg-rose-500/10">مشاهده محصولات</Link>
                </section>
            ) : (
                <>
                    <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block dark:border-white/10 dark:bg-[#171923]">
                        <table className="w-full table-fixed text-right text-sm">
                            <caption className="sr-only">فهرست محصولات موردعلاقهٔ شما</caption>
                            <colgroup>
                                <col className="w-24" />
                                <col />
                                <col className="w-36" />
                                <col className="w-32" />
                                <col className="w-64" />
                            </colgroup>
                            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-300">
                                <tr>
                                    <th scope="col" className="px-4 py-3">تصویر</th>
                                    <th scope="col" className="px-4 py-3">نام محصول</th>
                                    <th scope="col" className="px-4 py-3">قیمت</th>
                                    <th scope="col" className="px-4 py-3">وضعیت</th>
                                    <th scope="col" className="px-4 py-3">عملیات</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                                {favorites.data.map(favorite => {
                                    const product = favorite.product;
                                    const stock = availability(product);
                                    const productHref = productDetailHref(product.slug);
                                    return (
                                        <tr key={favorite.id} className="align-middle">
                                            <td className="px-4 py-3">
                                                {productHref ? <Link href={productHref} aria-label={`مشاهده ${product.name}`} className="relative block size-16 overflow-hidden rounded-xl bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:bg-white/[0.035]">
                                                    <ProductImageView image={primaryProductImage(product.images)} productName={product.name} sizes="64px" />
                                                </Link> : <span className="relative block size-16 overflow-hidden rounded-xl bg-slate-50 dark:bg-white/[0.035]"><ProductImageView image={primaryProductImage(product.images)} productName={product.name} sizes="64px" /></span>}
                                            </td>
                                            <th scope="row" className="px-4 py-3 text-right font-semibold">
                                                {productHref ? <Link href={productHref} className="block break-words leading-6 hover:text-rose-600">{product.name}</Link> : <span className="block break-words leading-6">{product.name}</span>}
                                                <span className="mt-1 block text-xs font-normal text-slate-500">افزوده‌شده: {formatAddedDate(favorite.createdAt)}</span>
                                            </th>
                                            <td className="px-4 py-3 whitespace-nowrap tabular-nums">{formatPrice(product.price)} تومان</td>
                                            <td className={`px-4 py-3 text-xs font-semibold ${stock.className}`}>{stock.label}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap items-center gap-1">
                                                    {productHref ? <Link href={productHref} title="مشاهده" aria-label="مشاهده" className={`${actionClass} size-10 min-w-10 p-0 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5`}>
                                                        <Eye aria-hidden="true" size={16} />
                                                    </Link> : null}
                                                    {stock.available && <button type="button" disabled={addCart.isPending} onClick={() => addCart.mutate(product.id)} className={`${actionClass} bg-rose-500 text-white hover:bg-rose-600`}>
                                                        <ShoppingBag aria-hidden="true" size={15} />{addCart.isPending && addCart.variables === product.id ? "در حال افزودن..." : "افزودن به سبد"}
                                                    </button>}
                                                    <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(product.id)} aria-label={`حذف ${product.name} از علاقه‌مندی‌ها`} className={`${actionClass} text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10`}>
                                                        <Trash2 aria-hidden="true" size={15} />حذف
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <section aria-label="فهرست موبایلی علاقه‌مندی‌ها" className="space-y-2 md:hidden">
                        {favorites.data.map(favorite => {
                            const product = favorite.product;
                            const stock = availability(product);
                            const productHref = productDetailHref(product.slug);
                            return (
                                <article key={favorite.id} className="flex min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#171923]">
                                    {productHref ? <Link href={productHref} aria-label={`مشاهده ${product.name}`} className="relative size-[68px] shrink-0 overflow-hidden rounded-lg bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:bg-white/[0.035]">
                                        <ProductImageView image={primaryProductImage(product.images)} productName={product.name} sizes="68px" />
                                    </Link> : <span className="relative size-[68px] shrink-0 overflow-hidden rounded-lg bg-slate-50 dark:bg-white/[0.035]"><ProductImageView image={primaryProductImage(product.images)} productName={product.name} sizes="68px" /></span>}
                                    <div className="min-w-0 flex-1">
                                        {productHref ? <Link href={productHref} className="block break-words text-sm font-semibold leading-5 hover:text-rose-600">{product.name}</Link> : <span className="block break-words text-sm font-semibold leading-5">{product.name}</span>}
                                        <p className="mt-1 text-[11px] text-slate-500">افزوده‌شده: {formatAddedDate(favorite.createdAt)}</p>
                                        <p className="mt-1 break-words text-xs text-slate-500">{formatPrice(product.price)} تومان</p>
                                        <p className={`mt-1 text-xs font-medium ${stock.className}`}>{stock.label}</p>
                                        <div className="mt-2 flex flex-wrap gap-1">
                                            {productHref ? <Link href={productHref} title="مشاهده" aria-label="مشاهده" className={`${actionClass} size-10 min-w-10 p-0 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5`}><Eye aria-hidden="true" size={16} /></Link> : null}
                                            {stock.available && <button type="button" disabled={addCart.isPending} onClick={() => addCart.mutate(product.id)} className={`${actionClass} px-2 bg-rose-500 text-white hover:bg-rose-600`}><ShoppingBag aria-hidden="true" size={14} />افزودن</button>}
                                            <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(product.id)} aria-label={`حذف ${product.name} از علاقه‌مندی‌ها`} className={`${actionClass} px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10`}><Trash2 aria-hidden="true" size={14} />حذف</button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </section>
                </>
            )}

            {(remove.isError || addCart.isError) && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300">عملیات انجام نشد؛ اتصال یا موجودی محصول را بررسی کنید و دوباره تلاش کنید.</p>}
            {addCart.isSuccess && addedProductId && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">محصول به سبد خرید اضافه شد.</p>}
        </div>
    );
}
