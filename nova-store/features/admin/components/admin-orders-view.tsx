"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, ChevronLeft, ChevronRight, Eye, LoaderCircle, Search, X } from "lucide-react";
import { AdminDialog } from "@/features/admin/components/admin-dialog";
import { formatAdminPrice } from "@/features/admin/formatters";
import { getBrowserApiClient } from "@/lib/api/browser";
import { queryKeys } from "@/lib/query/keys";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductImageView } from "@/features/products/components/product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { nextOrderStatus, orderStatusClass, orderStatusLabel } from "@/features/orders/order-status";

const PAGE_SIZE = 20;
type AdminOrder = ApiSchemas["AdminOrder"];
type OrderStatus = ApiSchemas["OrderStatus"];
type NextStatus = ApiSchemas["UpdateOrderStatusRequest"]["status"];
type Confirmation = { id: string; orderNumber: string; next: NextStatus } | null;

function dateLabel(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.valueOf())
        ? value
        : new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function StatusBadge({ status }: { status: OrderStatus }) {
    return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${orderStatusClass[status]}`}>{orderStatusLabel[status]}</span>;
}

function customerLabel(order: AdminOrder) {
    const name = [order.customer.firstName, order.customer.lastName].filter(Boolean).join(" ");
    return name || order.order.address.receiverName || order.customer.email;
}

function OrderDetails({ data }: { data: AdminOrder }) {
    const order = data.order;
    return <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-white/10">
            <div className="min-w-0"><p className="text-xs text-slate-500">شماره سفارش</p><p dir="ltr" className="mt-1 break-all text-left font-bold">{order.orderNumber}</p><p className="mt-1 text-xs text-slate-500">{dateLabel(order.createdAt)}</p></div>
            <StatusBadge status={order.status} />
        </div>
        <section className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
            <h3 className="font-bold">مشتری</h3>
            <p className="mt-2 text-sm">{customerLabel(data)}</p>
            <p dir="ltr" className="mt-1 break-all text-right text-xs text-slate-500">{data.customer.email}</p>
            {data.customer.phone && <p dir="ltr" className="mt-1 text-right text-xs text-slate-500">{data.customer.phone}</p>}
        </section>
        <section className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
            <h3 className="font-bold">اقلام سفارش</h3>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-white/[0.07]">
                {order.items.map(item => <div key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-slate-50 dark:bg-white/[0.035]"><ProductImageView image={primaryProductImage(item.images)} productName={item.productName} sizes="48px" /></div>
                    <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{item.productName}</p><p className="text-xs text-slate-500">{item.quantity.toLocaleString("fa-IR")} × {formatAdminPrice(item.unitPrice)}</p></div>
                    <p className="shrink-0 text-sm font-semibold">{formatAdminPrice(item.lineTotal)}</p>
                </div>)}
            </div>
        </section>
        <section className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
            <h3 className="font-bold">نشانی ثبت‌شده</h3>
            <p className="mt-2 text-sm">{order.address.receiverName} · {order.address.receiverPhone}</p>
            <p className="mt-1 break-words text-sm leading-6">{order.address.province}، {order.address.city}، {order.address.address}</p>
            <p className="mt-1 text-xs text-slate-500">کد پستی: {order.address.postalCode}{order.address.plaque ? ` · پلاک ${order.address.plaque}` : ""}{order.address.unit ? ` · واحد ${order.address.unit}` : ""}</p>
        </section>
        <dl className="space-y-2 rounded-xl border border-slate-200 p-4 text-sm dark:border-white/10">
            <div className="flex justify-between gap-4"><dt className="text-slate-500">جمع کالاها</dt><dd>{formatAdminPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">هزینه ارسال</dt><dd>{formatAdminPrice(order.shippingCost)}</dd></div>
            <div className="flex justify-between gap-4 border-t border-slate-100 pt-3 font-bold dark:border-white/[0.07]"><dt>مبلغ کل</dt><dd>{formatAdminPrice(order.total)}</dd></div>
        </dl>
    </div>;
}

export function AdminOrdersView() {
    const queryClient = useQueryClient();
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [detailId, setDetailId] = useState<string | null>(null);
    const [confirmation, setConfirmation] = useState<Confirmation>(null);
    const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

    const filters = { page, limit: PAGE_SIZE, search, status };
    const list = useQuery({
        queryKey: queryKeys.admin.orders(filters),
        queryFn: async () => {
            const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
            if (search) params.set("search", search);
            if (status) params.set("status", status);
            return (await getBrowserApiClient().get<ApiSchemas["AdminOrderListResponse"]>(`/admin/orders?${params.toString()}`)).data;
        },
    });
    const detail = useQuery({
        queryKey: queryKeys.admin.order(detailId ?? ""),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["AdminOrderResponse"]>(`/admin/orders/${encodeURIComponent(detailId ?? "")}`)).data.data,
        enabled: Boolean(detailId),
    });
    const changeStatus = useMutation({
        mutationFn: async (change: { id: string; status: NextStatus }) => (await getBrowserApiClient().patch<ApiSchemas["OrderResponse"], ApiSchemas["UpdateOrderStatusRequest"]>(`/admin/orders/${encodeURIComponent(change.id)}/status`, { body: { status: change.status } })).data.data,
        onSuccess: async order => {
            setFeedback({ kind: "success", text: `وضعیت سفارش ${order.orderNumber} به «${orderStatusLabel[order.status]}» تغییر کرد.` });
            setConfirmation(null);
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["admin", "orders"] }),
                detailId ? queryClient.invalidateQueries({ queryKey: queryKeys.admin.order(detailId) }) : Promise.resolve(),
            ]);
        },
        onError: () => setFeedback({ kind: "error", text: "تغییر وضعیت ثبت نشد؛ وضعیت فعلی را دوباره بارگیری کنید." }),
    });

    function applySearch() {
        setPage(1);
        setSearch(searchInput.trim());
    }

    const items = list.data?.data ?? [];
    const meta = list.data?.meta;
    const pending = changeStatus.isPending;

    return <div className="space-y-5">
        <header className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
            <h2 className="text-lg font-extrabold">مدیریت سفارش‌ها</h2>
            <p className="mt-1 text-sm text-slate-500">جست‌وجو، بررسی جزئیات و پیشبرد سفارش در چرخهٔ پشتیبانی‌شده</p>
            <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto]">
                <form className="flex gap-2" onSubmit={event => { event.preventDefault(); applySearch(); }}>
                    <label htmlFor="admin-orders-search" className="sr-only">جست‌وجوی شماره سفارش یا مشتری</label>
                    <div className="relative min-w-0 flex-1"><Search aria-hidden="true" className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input id="admin-orders-search" value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="شماره سفارش، نام یا تلفن مشتری، ایمیل" className="h-11 w-full rounded-xl border border-slate-200 bg-transparent pr-10 pl-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:border-white/10" /></div>
                    <button type="submit" className="h-11 shrink-0 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600">جست‌وجو</button>
                </form>
                <label className="sr-only" htmlFor="admin-orders-status">فیلتر وضعیت سفارش</label>
                <select id="admin-orders-status" value={status} onChange={event => { setPage(1); setStatus(event.target.value); }} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-[#171923]">
                    <option value="">همهٔ وضعیت‌ها</option>
                    {Object.entries(orderStatusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                {(search || status) && <button type="button" onClick={() => { setSearch(""); setSearchInput(""); setStatus(""); setPage(1); }} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10"><X size={15} />پاک‌کردن فیلتر</button>}
            </div>
        </header>

        {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${feedback.kind === "error" ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300" : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300"}`}>{feedback.text}</p>}
        {list.isPending ? <p role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#171923]">در حال دریافت سفارش‌ها...</p> : list.isError ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#171923]"><p role="alert" className="text-sm text-rose-600">فهرست سفارش‌ها بارگیری نشد.</p><button type="button" onClick={() => void list.refetch()} className="mt-3 text-sm underline">تلاش دوباره</button></div> : items.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-white/15">سفارشی با این معیارها پیدا نشد.</p> : <>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#171923]">
                <table className="w-full min-w-[900px] table-fixed text-right text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-white/[0.035]"><tr>
                        <th scope="col" className="w-[20%] border-b border-l border-slate-200 px-4 py-4 dark:border-white/10">شماره سفارش</th>
                        <th scope="col" className="w-[21%] border-b border-l border-slate-200 px-4 py-4 dark:border-white/10">مشتری</th>
                        <th scope="col" className="w-[19%] border-b border-l border-slate-200 px-4 py-4 dark:border-white/10">تاریخ</th>
                        <th scope="col" className="w-[15%] border-b border-l border-slate-200 px-4 py-4 dark:border-white/10">مبلغ کل</th>
                        <th scope="col" className="w-[13%] border-b border-l border-slate-200 px-4 py-4 dark:border-white/10">وضعیت</th>
                        <th scope="col" className="w-[12%] border-b border-slate-200 px-4 py-4 dark:border-white/10">عملیات</th>
                    </tr></thead>
                    <tbody>{items.map(entry => {
                        const order = entry.order;
                        const next = nextOrderStatus[order.status];
                        return <tr key={order.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                            <td className="border-b border-l border-slate-100 px-4 py-4 dark:border-white/[0.07]"><span dir="ltr" className="block break-all text-left text-xs font-semibold">{order.orderNumber}</span></td>
                            <td className="border-b border-l border-slate-100 px-4 py-4 dark:border-white/[0.07]"><p className="truncate font-medium">{customerLabel(entry)}</p><p dir="ltr" className="mt-1 truncate text-right text-xs text-slate-500">{entry.customer.email}</p></td>
                            <td className="border-b border-l border-slate-100 px-4 py-4 text-xs dark:border-white/[0.07]">{dateLabel(order.createdAt)}</td>
                            <td className="border-b border-l border-slate-100 px-4 py-4 font-semibold dark:border-white/[0.07]">{formatAdminPrice(order.total)}</td>
                            <td className="border-b border-l border-slate-100 px-4 py-4 dark:border-white/[0.07]"><StatusBadge status={order.status} /></td>
                            <td className="border-b border-slate-100 px-3 py-4 dark:border-white/[0.07]"><div className="flex flex-wrap gap-1.5"><button type="button" onClick={() => setDetailId(order.id)} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-2 text-xs font-semibold dark:border-white/10"><Eye size={14} />جزئیات</button>{next && <button type="button" disabled={pending} onClick={() => { setFeedback(null); setConfirmation({ id: order.id, orderNumber: order.orderNumber, next }); }} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-rose-500 px-2 text-xs font-semibold text-white disabled:opacity-50"><BadgeCheck size={14} />مرحله بعد</button>}</div></td>
                        </tr>;
                    })}</tbody>
                </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-[#171923]">
                <p className="text-xs text-slate-500">{meta?.total.toLocaleString("fa-IR")} سفارش · صفحهٔ {meta?.page.toLocaleString("fa-IR")} از {meta?.totalPages.toLocaleString("fa-IR")}</p>
                <nav aria-label="صفحه‌بندی سفارش‌های مدیریت" className="flex items-center gap-2"><button type="button" disabled={!meta || page <= 1 || list.isFetching} onClick={() => setPage(current => Math.max(1, current - 1))} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 disabled:opacity-40 dark:border-white/10"><ChevronRight size={15} />قبلی</button><button type="button" disabled={!meta || page >= meta.totalPages || list.isFetching} onClick={() => setPage(current => current + 1)} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 disabled:opacity-40 dark:border-white/10">بعدی<ChevronLeft size={15} /></button></nav>
            </div>
        </>}

        <AdminDialog open={Boolean(detailId)} onOpenChange={open => { if (!open) setDetailId(null); }} title="جزئیات سفارش" description="اطلاعات سفارش و مشتری از API مدیریت دریافت می‌شود.">
            {detail.isPending ? <p role="status" className="py-8 text-center text-sm text-slate-500">در حال دریافت جزئیات...</p> : detail.isError ? <div><p role="alert" className="text-sm text-rose-600">جزئیات سفارش دریافت نشد.</p><button type="button" onClick={() => void detail.refetch()} className="mt-2 text-sm underline">تلاش دوباره</button></div> : detail.data ? <OrderDetails data={detail.data} /> : null}
        </AdminDialog>

        <AdminDialog open={Boolean(confirmation)} onOpenChange={open => { if (!open && !pending) setConfirmation(null); }} title="تأیید تغییر وضعیت" description="فقط مرحلهٔ بعدی چرخهٔ پشتیبانی‌شده قابل ثبت است." size="sm">
            {confirmation && <div className="space-y-4">
                <p className="text-sm leading-6">وضعیت سفارش <span dir="ltr" className="font-semibold">{confirmation.orderNumber}</span> از وضعیت فعلی به <strong>{orderStatusLabel[confirmation.next]}</strong> تغییر کند؟ این عملیات بر اساس وضعیت ذخیره‌شده در backend اعتبارسنجی می‌شود.</p>
                {changeStatus.isError && <p role="alert" className="text-sm text-rose-600">تغییر وضعیت انجام نشد؛ ممکن است سفارش هم‌زمان تغییر کرده باشد.</p>}
                <div className="flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={() => changeStatus.mutate({ id: confirmation.id, status: confirmation.next })} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white disabled:opacity-50">{pending ? <LoaderCircle size={15} className="animate-spin" /> : <BadgeCheck size={15} />}تأیید تغییر</button><button type="button" disabled={pending} onClick={() => setConfirmation(null)} className="min-h-10 rounded-xl border border-slate-200 px-4 text-sm dark:border-white/10">انصراف</button></div>
            </div>}
        </AdminDialog>
    </div>;
}
