"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductImageView } from "@/features/products/components/product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";

export function CartView() {
    const queryClient = useQueryClient();
    const [addressId, setAddressId] = useState("");
    const cart = useQuery({ queryKey: queryKeys.cart(), queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["CartResponse"]>("/cart")).data.data });
    const addresses = useQuery({ queryKey: queryKeys.account.addresses(), queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["AddressListResponse"]>("/users/me/addresses")).data.data });
    const selectedAddressId = addressId || addresses.data?.find((address) => address.isDefault)?.id || "";
    const refresh = () => { void queryClient.invalidateQueries({ queryKey: queryKeys.cart() }); };
    const update = useMutation({ mutationFn: ({ id, quantity }: { id: string; quantity: number }) => getBrowserApiClient().patch<ApiSchemas["CartResponse"], ApiSchemas["UpdateCartItemRequest"]>(`/cart/items/${encodeURIComponent(id)}`, { body: { quantity } }), onSuccess: refresh });
    const remove = useMutation({ mutationFn: (id: string) => getBrowserApiClient().delete(`/cart/items/${encodeURIComponent(id)}`), onSuccess: refresh });
    const clear = useMutation({ mutationFn: () => getBrowserApiClient().delete<ApiSchemas["CartResponse"]>("/cart"), onSuccess: refresh });
    const checkout = useMutation({ mutationFn: async (selectedAddressId: string) => (await getBrowserApiClient().post<ApiSchemas["OrderResponse"], ApiSchemas["CreateOrderRequest"]>("/orders", { body: { addressId: selectedAddressId } })).data.data, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: queryKeys.cart() }); await queryClient.invalidateQueries({ queryKey: queryKeys.account.orders() }); } });

    if (cart.isPending) return <p role="status">در حال دریافت سبد خرید...</p>;
    if (cart.isError) return <div className="rounded-2xl border p-8 text-center text-rose-600"><p role="alert">دریافت سبد خرید ناموفق بود.</p><button type="button" onClick={() => void cart.refetch()} className="mt-3 text-sm underline">تلاش دوباره</button></div>;

    return <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="space-y-3" aria-label="اقلام سبد خرید">
            {cart.data.items.length ? cart.data.items.map(item => <article key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923] sm:p-5">
                <Link href={`/products/${encodeURIComponent(item.productId)}`} aria-label={`مشاهده ${item.product.name}`} className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-slate-50 dark:bg-white/[0.035] sm:size-28">
                    <ProductImageView image={primaryProductImage(item.product.images)} productName={item.product.name} sizes="112px" />
                </Link>
                <div className="min-w-0 flex-1"><Link href={`/products/${encodeURIComponent(item.productId)}`} className="font-bold hover:text-rose-500">{item.product.name}</Link><p className="mt-1 text-xs text-slate-500">قیمت {formatPrice(item.unitPrice)} تومان · موجودی {item.product.stock.toLocaleString("fa-IR")}</p></div>
                <strong className="min-w-24 text-left">{formatPrice(item.lineTotal)} تومان</strong>
                <div className="flex items-center gap-3" aria-label={`تعداد ${item.product.name}`}>
                    <button type="button" aria-label="کاهش تعداد" disabled={update.isPending || remove.isPending} onClick={() => item.quantity === 1 ? remove.mutate(item.productId) : update.mutate({ id: item.productId, quantity: item.quantity - 1 })} className="flex size-9 items-center justify-center rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50 dark:border-white/10"><Minus size={16} /></button>
                    <span aria-live="polite" className="min-w-6 text-center">{item.quantity}</span>
                    <button type="button" aria-label="افزایش تعداد" disabled={update.isPending || item.quantity >= item.product.stock} onClick={() => update.mutate({ id: item.productId, quantity: item.quantity + 1 })} className="flex size-9 items-center justify-center rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50 dark:border-white/10"><Plus size={16} /></button>
                    <button type="button" aria-label={`حذف ${item.product.name} از سبد`} disabled={remove.isPending} onClick={() => remove.mutate(item.productId)} className="flex size-9 items-center justify-center rounded-lg text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50"><Trash2 size={16} /></button>
                </div>
            </article>) : <section className="rounded-2xl border border-dashed p-12 text-center"><ShoppingBag className="mx-auto text-slate-400" /><p className="mt-3 font-bold">سبد خرید خالی است</p><Link className="mt-4 inline-block text-sm text-rose-500" href="/products">مشاهده محصولات</Link></section>}
            {(update.isError || remove.isError || clear.isError) && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">به‌روزرسانی سبد انجام نشد؛ دوباره تلاش کنید.</p>}
        </section>
        <aside className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]"><h2 className="font-bold">خلاصه سفارش</h2>{cart.data.items.length > 0 && <button type="button" disabled={clear.isPending} onClick={() => { if (window.confirm("همه اقلام سبد حذف شوند؟")) clear.mutate(); }} className="text-xs text-rose-600 disabled:opacity-50">خالی کردن سبد</button>}<div className="flex justify-between text-sm"><span>تعداد کالا</span><span>{cart.data.totalQuantity}</span></div><div className="flex justify-between border-t pt-3 dark:border-white/10"><strong>مجموع</strong><strong>{formatPrice(cart.data.totalPrice)} تومان</strong></div><label className="block space-y-2 text-sm"><span>نشانی ارسال</span><select value={selectedAddressId} onChange={event => setAddressId(event.target.value)} disabled={addresses.isPending || addresses.isError} className="h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-60 dark:border-white/10"><option value="">{addresses.isPending ? "در حال دریافت نشانی‌ها..." : "انتخاب نشانی"}</option>{addresses.data?.map(address => <option key={address.id} value={address.id}>{address.title || "نشانی"} · {address.city}</option>)}</select></label>{addresses.isError && <div className="text-xs text-rose-600"><p role="alert">دریافت نشانی‌ها ناموفق بود.</p><button type="button" onClick={() => void addresses.refetch()} className="mt-1 underline">تلاش دوباره</button></div>}{!addresses.isPending && !addresses.isError && !addresses.data?.length && <Link href="/account/addresses" className="text-xs text-rose-500">برای ثبت سفارش ابتدا نشانی اضافه کنید.</Link>}<button type="button" disabled={!cart.data.items.length || !selectedAddressId || addresses.isPending || addresses.isError || checkout.isPending} onClick={() => checkout.mutate(selectedAddressId)} className="h-11 w-full rounded-xl bg-rose-500 px-4 text-sm font-bold text-white disabled:opacity-50">{checkout.isPending ? "در حال ثبت سفارش..." : "ثبت سفارش"}</button>{checkout.isSuccess && <Link href={`/account/orders/${checkout.data.id}`} className="block text-sm text-emerald-600">سفارش ثبت شد؛ مشاهده جزئیات</Link>}{checkout.isError && <p role="alert" className="text-xs text-rose-600">سفارش ثبت نشد؛ موجودی، سبد و نشانی را بررسی کنید.</p>}<p className="text-xs leading-5 text-slate-500">پرداخت درگاه و محاسبه هزینه ارسال در API موجود نیست؛ مقدار ارسال سفارش طبق backend فعلاً صفر است.</p></aside>
    </div>;
}
