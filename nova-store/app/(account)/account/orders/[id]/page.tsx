import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { OrderDetailView } from "@/features/account/components/orders/order-detail-view";

type PageProps = {
    params: Promise<{ id: string }>;
};

export default function Page({ params }: PageProps) {
    return (
        <Suspense fallback={<OrderDetailFallback />}>
            <OrderDetails params={params} />
        </Suspense>
    );
}

async function OrderDetails({ params }: PageProps) {
    const { id } = await params;
    return <OrderDetailView orderId={id} />;
}

function OrderDetailFallback() {
    return (
        <div className="space-y-5" role="status" aria-label="در حال بارگذاری جزئیات سفارش">
            <Link href="/account/orders" className="inline-flex h-5 items-center gap-2 text-sm text-slate-500 hover:text-rose-500">
                <ArrowRight size={16} aria-hidden="true" />
                بازگشت به سفارش‌ها
            </Link>
            <span className="sr-only">در حال بارگذاری...</span>
            <section aria-hidden="true" className="min-h-32 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="h-4 w-28 rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="mt-3 h-6 w-56 max-w-full rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="mt-3 h-3 w-36 rounded bg-slate-100 dark:bg-white/[0.06]" />
            </section>
            <section aria-hidden="true" className="min-h-64 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="h-5 w-36 rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="mt-5 h-20 rounded-xl bg-slate-50 dark:bg-white/[0.025]" />
                <div className="mt-5 space-y-3">
                    <div className="h-4 rounded bg-slate-50 dark:bg-white/[0.025]" />
                    <div className="h-4 rounded bg-slate-50 dark:bg-white/[0.025]" />
                    <div className="h-4 rounded bg-slate-50 dark:bg-white/[0.025]" />
                </div>
            </section>
            <section aria-hidden="true" className="grid gap-4 lg:grid-cols-2">
                <div className="min-h-36 rounded-2xl border border-slate-200/80 bg-white dark:border-white/[0.07] dark:bg-[#171923]" />
                <div className="min-h-36 rounded-2xl border border-slate-200/80 bg-white dark:border-white/[0.07] dark:bg-[#171923]" />
            </section>
        </div>
    );
}
