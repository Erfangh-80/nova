"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ChevronLeft, CircleCheck, Clock3, XCircle, Package } from "lucide-react";

const orders = [
    { id: "ORD-2025-0481", date: "۱۴۰۵/۰۷/۲۵", amount: "۳,۲۰۰,۰۰۰", status: "پرداخت شده", kind: "success" },
    { id: "ORD-2025-0392", date: "۱۴۰۵/۰۷/۱۸", amount: "۱,۶۱۵,۰۰۰", status: "در انتظار پرداخت", kind: "pending" },
    { id: "ORD-2025-0274", date: "۱۴۰۵/۰۷/۰۹", amount: "۸۹۰,۰۰۰", status: "لغو شده", kind: "cancelled" },
];
const badge = {
    success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
    pending: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
    cancelled: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
};

export function OrdersView() {
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("همه");
    const filtered = useMemo(() => orders.filter(o =>
        o.id.toLowerCase().includes(query.toLowerCase()) &&
        (filter === "همه" || (filter === "موفق" && o.kind === "success") || (filter === "در انتظار" && o.kind === "pending") || (filter === "لغو شده" && o.kind === "cancelled"))
    ), [query, filter]);

    return <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div><h2 className="text-lg font-extrabold">سفارش‌های من</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">سفارش‌ها و وضعیت پرداخت خود را مدیریت کنید.</p></div>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative"><Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="جستجو با کد سفارش" className="h-10 w-full rounded-xl border border-slate-200 bg-transparent pr-9 pl-3 text-sm outline-none focus:border-rose-300 sm:w-56 dark:border-white/10" /></div>
                    <select value={filter} onChange={e => setFilter(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-rose-300 dark:border-white/10 dark:bg-[#171923]"><option>همه</option><option>موفق</option><option>در انتظار</option><option>لغو شده</option></select>
                </div>
            </div>
        </section>
        <section className="space-y-3">{filtered.map(o => <article key={o.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-white/[0.07] dark:bg-[#171923]">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 dark:bg-white/[0.04]"><Package size={20} /></div>
                <div className="min-w-0 flex-1"><p className="text-sm font-bold">کد سفارش: <span dir="ltr" className="inline-block">{o.id}</span></p><p className="mt-2 text-xs text-slate-400">تاریخ ثبت: {o.date}</p></div>
                <div className="flex flex-wrap items-center gap-3"><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${badge[o.kind as keyof typeof badge]}`}>{o.kind === "success" ? <CircleCheck size={14} /> : o.kind === "pending" ? <Clock3 size={14} /> : <XCircle size={14} />} {o.status}</span><p className="text-sm font-extrabold">{o.amount} <span className="text-xs font-normal text-slate-400">تومان</span></p><Link href={`/account/orders/${o.id}`} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold hover:border-rose-200 hover:text-rose-500 dark:border-white/10">مشاهده جزئیات <ChevronLeft size={14} /></Link></div>
            </div></article>)}
            {!filtered.length && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#171923]">سفارشی با این مشخصات پیدا نشد.</div>}
        </section>
    </div>;
}