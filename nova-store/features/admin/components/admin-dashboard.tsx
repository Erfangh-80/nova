"use client";

import { useQuery } from "@tanstack/react-query";
import { Boxes, CircleAlert, Layers3, Package, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { useInitialAdminDashboard } from "@/features/admin/components/admin-data-provider";

async function getDashboard(): Promise<ApiSchemas["DashboardStats"]> {
    return (await getBrowserApiClient().get<ApiSchemas["DashboardResponse"]>("/admin/dashboard")).data.data;
}

function number(value: number) {
    return value.toLocaleString("fa-IR");
}

function MetricCard({ title, count, detail, icon: Icon, accent, progress, progressLabel }: {
    title: string;
    count: number;
    detail: string;
    icon: typeof Users;
    accent: "rose" | "blue" | "violet";
    progress?: number;
    progressLabel?: string;
}) {
    const accents = {
        rose: { icon: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300", bar: "bg-rose-500" },
        blue: { icon: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300", bar: "bg-sky-500" },
        violet: { icon: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300", bar: "bg-violet-500" },
    }[accent];
    return <Card className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923] sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p><p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums">{number(count)}</p></div><span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${accents.icon}`}><Icon aria-hidden="true" className="size-5" /></span></div>
        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.06]"><p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{detail}</p>{progress !== undefined ? <div className="mt-3"><div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500"><span>{progressLabel}</span><span className="tabular-nums">{number(progress)}٪</span></div><div role="progressbar" aria-label={progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]"><span className={`block h-full rounded-full transition-[width] ${accents.bar}`} style={{ width: `${progress}%` }} /></div></div> : null}</div>
    </Card>;
}

function percent(part: number, total: number) {
    return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function AdminDashboard() {
    const initialData = useInitialAdminDashboard();
    const query = useQuery({ queryKey: ["admin", "dashboard"], queryFn: getDashboard, initialData });
    if (query.isPending) return <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map(item => <Card key={item} className="h-44 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923]"><div className="h-4 w-24 rounded bg-slate-100 dark:bg-white/[0.07]" /><div className="mt-5 h-8 w-20 rounded bg-slate-100 dark:bg-white/[0.07]" /><div className="mt-7 h-3 w-40 rounded bg-slate-100 dark:bg-white/[0.07]" /></Card>)}</div>;
    if (query.isError) return <Card role="alert" className="rounded-2xl border border-rose-200 bg-white p-6 ring-0 dark:border-rose-400/20 dark:bg-[#171923]"><div className="flex items-start gap-3"><CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-rose-500" /><div><h2 className="font-bold">دریافت آمار داشبورد ممکن نشد</h2><p className="mt-1 text-sm text-slate-500">{query.error instanceof ApiError && query.error.status === 401 ? "نشست شما پایان یافته است؛ دوباره وارد شوید." : "ارتباط با سرویس برقرار نشد. دوباره تلاش کنید."}</p><Button type="button" variant="outline" onClick={() => void query.refetch()} className="mt-4 h-10 gap-2 rounded-xl"><RefreshCw aria-hidden="true" className="size-4" />تلاش دوباره</Button></div></div></Card>;

    const stats = query.data;
    return <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923] sm:p-7"><div className="pointer-events-none absolute -left-14 -top-24 size-56 rounded-full bg-rose-100/60 blur-3xl dark:bg-rose-500/[0.08]" /><div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"><Boxes aria-hidden="true" className="size-5" /></span><div><p className="text-xs font-semibold text-rose-600 dark:text-rose-300">NOVA · پنل مدیریت</p><h2 className="mt-1 text-xl font-extrabold sm:text-2xl">نمای کلی فروشگاه</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">خلاصه‌ای از داده‌های فعلی فروشگاه؛ آمار مستقیماً از سرویس مدیریت دریافت می‌شود.</p></div></div><Button type="button" variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching} className="h-10 gap-2 self-start rounded-xl"><RefreshCw aria-hidden="true" className={`size-4 ${query.isFetching ? "animate-spin" : ""}`} />به‌روزرسانی</Button></div></section>
        <section aria-label="آمار فروشگاه" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard title="کاربران" count={stats.users.total} detail={`${number(stats.users.active)} حساب فعال · ${number(stats.users.inactive)} حساب غیرفعال`} icon={Users} accent="rose" progress={percent(stats.users.active, stats.users.total)} progressLabel="کاربران فعال" />
            <MetricCard title="محصولات" count={stats.products.total} detail={`${number(stats.products.published)} منتشرشده · ${number(stats.products.draft)} پیش‌نویس · ${number(stats.products.inactive)} غیرفعال`} icon={Package} accent="blue" progress={percent(stats.products.published, stats.products.total)} progressLabel="محصولات منتشرشده" />
            <MetricCard title="دسته‌بندی‌ها" count={stats.categories.total} detail="تعداد دسته‌بندی‌های ثبت‌شده در فروشگاه" icon={Layers3} accent="violet" />
        </section>
        <section className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/[0.07] dark:bg-white/[0.025]"><CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-400" /><p className="text-xs leading-6 text-slate-500 dark:text-slate-400">داشبورد API آمار کاربران، محصولات و دسته‌بندی‌ها را ارائه می‌کند؛ تعداد سفارش‌ها و درآمد در این endpoint موجود نیستند و در این صفحه نمایش داده نمی‌شوند.</p></section>
    </div>;
}
