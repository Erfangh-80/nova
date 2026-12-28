"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { CircleCheck, Clock3, Package, XCircle } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import { ProductImageView } from "@/features/products/components/product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
import type { ApiSchemas } from "@/lib/api/types";
const statusLabel: Record<ApiSchemas["OrderStatus"], string> = { PENDING:"در انتظار",CONFIRMED:"تأیید شده",PROCESSING:"در حال پردازش",SHIPPED:"ارسال شده",DELIVERED:"تحویل شده",CANCELLED:"لغو شده" };
export function OrdersView() {
 const query=useQuery({queryKey:queryKeys.account.orders(),queryFn:async()=>(await getBrowserApiClient().get<ApiSchemas["OrderListResponse"]>("/orders")).data.data});
 if(query.isPending)return <p role="status" className="rounded-2xl border p-8">در حال بارگیری سفارش‌ها...</p>;
 if(query.isError)return <div className="rounded-2xl border p-8 text-center text-rose-600"><p role="alert">دریافت سفارش‌ها ناموفق بود.</p><button type="button" onClick={() => void query.refetch()} className="mt-3 text-sm underline">تلاش دوباره</button></div>;
 return <div className="space-y-4"><section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]"><h2 className="text-lg font-extrabold">سفارش‌های من</h2><p className="mt-1 text-sm text-slate-500">{query.data.length} سفارش ثبت‌شده در حساب شما</p></section>{query.data.length?query.data.map(order=><article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]"><div className="flex flex-wrap items-center gap-4"><Package className="text-rose-500"/><div className="min-w-0 flex-1"><p className="font-bold" dir="ltr">{order.orderNumber}</p><p className="mt-1 text-xs text-slate-500">{new Date(order.createdAt).toLocaleString("fa-IR")}</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs dark:bg-white/10">{order.status==="DELIVERED"?<CircleCheck size={14}/>:order.status==="CANCELLED"?<XCircle size={14}/>:<Clock3 size={14}/>} {statusLabel[order.status]}</span><div className="flex items-center gap-1" aria-label="تصاویر اقلام سفارش">{order.items.slice(0, 3).map(item => <span key={item.id} className="relative size-10 overflow-hidden rounded-lg bg-slate-50 dark:bg-white/[0.035]"><ProductImageView image={primaryProductImage(item.images)} productName={item.productName} sizes="40px" /></span>)}</div><strong>{formatPrice(order.total)} تومان</strong><Link href={`/account/orders/${order.id}`} className="rounded-lg border px-3 py-2 text-xs">جزئیات</Link></div></article>):<p className="rounded-2xl border border-dashed p-10 text-center text-sm text-slate-500">هنوز سفارشی ثبت نکرده‌اید.</p>}</div>;
}
