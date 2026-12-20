import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, LayoutGrid } from "lucide-react";

export function CatalogBanner() {
    return (
        <section aria-labelledby="catalog-banner-title" className="relative isolate overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-14">
            <span aria-hidden="true" className="absolute -left-20 -top-24 size-72 rounded-full border border-white/10" />
            <span aria-hidden="true" className="absolute -left-8 -top-12 size-48 rounded-full border border-white/10" />
            <span aria-hidden="true" className="absolute -bottom-24 right-1/3 size-64 rounded-full bg-primary/20 blur-3xl" />
            <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-2xl">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200">
                        <LayoutGrid aria-hidden="true" className="size-4 text-primary" />
                        کاتالوگ NOVA
                    </span>
                    <h2 id="catalog-banner-title" className="mt-4 text-xl font-black leading-8 sm:text-2xl lg:text-3xl">
                        جست‌وجو را از دستهٔ موردنیازتان شروع کنید
                    </h2>
                    <p className="mt-2 max-w-xl text-sm leading-7 text-slate-300">
                        دسته‌بندی‌های موجود را مرور کنید یا از فهرست کامل محصولات استفاده کنید.
                    </p>
                </div>
                <Link
                    href="/products"
                    className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white px-5 text-sm font-bold text-slate-950 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white/40"
                >
                    رفتن به کاتالوگ
                    <ArrowLeft aria-hidden="true" className="size-4" />
                </Link>
            </div>
            <ArrowUpLeft aria-hidden="true" className="absolute bottom-4 left-5 size-14 text-white/10 sm:bottom-6 sm:left-8 sm:size-20" strokeWidth={1} />
        </section>
    );
}
