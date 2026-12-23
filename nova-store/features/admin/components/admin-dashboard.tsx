"use client";

import { useQuery } from "@tanstack/react-query";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import { useInitialAdminDashboard } from "@/features/admin/components/admin-data-provider";

async function getDashboard(): Promise<ApiSchemas["DashboardStats"]> {
    return (await getBrowserApiClient().get<ApiSchemas["DashboardResponse"]>("/admin/dashboard")).data.data;
}

const cards = [
    { title: "کاربران", get: (d: ApiSchemas["DashboardStats"]) => `${d.users.total} کل · ${d.users.active} فعال` },
    { title: "محصولات", get: (d: ApiSchemas["DashboardStats"]) => `${d.products.total} کل · ${d.products.published} منتشرشده` },
    { title: "دسته‌بندی‌ها", get: (d: ApiSchemas["DashboardStats"]) => `${d.categories.total} مورد` },
];

export function AdminDashboard() {
    const initialData = useInitialAdminDashboard();
    const query = useQuery({ queryKey: ["admin", "dashboard"], queryFn: getDashboard, initialData });
    if (query.isPending) return <p role="status" className="rounded-2xl bg-white p-6 dark:bg-[#171923]">در حال دریافت آمار...</p>;
    if (query.isError) return <section role="alert" className="rounded-2xl border border-rose-200 bg-white p-6 dark:bg-[#171923]">{query.error instanceof ApiError && query.error.status === 401 ? "نشست شما پایان یافته است؛ دوباره وارد شوید." : "دریافت اطلاعات داشبورد ممکن نشد."} <button className="mr-3 underline" onClick={() => void query.refetch()}>تلاش دوباره</button></section>;
    return <section><h2 className="mb-4 text-xl font-bold">آمار ثبت‌شده در سامانه</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(card => <article key={card.title} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#171923]"><p className="text-sm text-slate-500">{card.title}</p><p className="mt-3 text-xl font-extrabold">{card.get(query.data)}</p>{card.title === "محصولات" && <p className="mt-2 text-xs text-slate-500">پیش‌نویس {query.data.products.draft} · غیرفعال {query.data.products.inactive}</p>}{card.title === "کاربران" && <p className="mt-2 text-xs text-slate-500">غیرفعال {query.data.users.inactive}</p>}</article>)}</div><p className="mt-5 text-xs text-slate-500">این صفحه فقط آمار بازگردانده‌شده از API را نشان می‌دهد؛ درآمد و تعداد سفارش در API داشبورد موجود نیست.</p></section>;
}
