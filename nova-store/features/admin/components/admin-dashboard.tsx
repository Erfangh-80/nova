"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { useInitialAdminDashboard } from "@/features/admin/components/admin-data-provider";

async function getDashboard(): Promise<ApiSchemas["DashboardStats"]> {
    return (await getBrowserApiClient().get<ApiSchemas["DashboardResponse"]>("/admin/dashboard")).data.data;
}

const cards = [
    { title: "کاربران", get: (data: ApiSchemas["DashboardStats"]) => `${data.users.total} کل · ${data.users.active} فعال` },
    { title: "محصولات", get: (data: ApiSchemas["DashboardStats"]) => `${data.products.total} کل · ${data.products.published} منتشرشده` },
    { title: "دسته‌بندی‌ها", get: (data: ApiSchemas["DashboardStats"]) => `${data.categories.total} مورد` },
];

export function AdminDashboard() {
    const initialData = useInitialAdminDashboard();
    const query = useQuery({ queryKey: ["admin", "dashboard"], queryFn: getDashboard, initialData });
    if (query.isPending) return <p role="status" className="rounded-2xl border border-slate-200/80 bg-white p-5 text-sm dark:border-white/[0.07] dark:bg-[#171923]">در حال دریافت آمار...</p>;
    if (query.isError) return <Card role="alert" className="rounded-2xl border border-rose-200 bg-white p-5 ring-0 dark:border-rose-400/20 dark:bg-[#171923]"><p>{query.error instanceof ApiError && query.error.status === 401 ? "نشست شما پایان یافته است؛ دوباره وارد شوید." : "دریافت اطلاعات داشبورد ممکن نشد."}</p><button className="mt-3 text-sm font-semibold text-rose-600 underline" onClick={() => void query.refetch()}>تلاش دوباره</button></Card>;
    return <section className="space-y-5"><header><h2 className="text-lg font-extrabold">نمای کلی فروشگاه</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">آمار بازگردانده‌شده از Nova API</p></header><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(card => <Card key={card.title} className="rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923]"><CardHeader className="p-0"><CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.title}</CardTitle></CardHeader><CardContent className="space-y-2 p-0"><p className="text-xl font-extrabold">{card.get(query.data)}</p>{card.title === "محصولات" ? <p className="text-xs text-slate-500">پیش‌نویس {query.data.products.draft} · غیرفعال {query.data.products.inactive}</p> : null}{card.title === "کاربران" ? <p className="text-xs text-slate-500">غیرفعال {query.data.users.inactive}</p> : null}</CardContent></Card>)}</div><p className="text-xs leading-6 text-slate-500">این صفحه فقط آمار API را نشان می‌دهد؛ درآمد و تعداد سفارش در endpoint داشبورد موجود نیست.</p></section>;
}
