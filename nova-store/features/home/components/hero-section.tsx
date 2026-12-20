import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, Sparkles } from "lucide-react";

export function HeroSection() {
    return (
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="relative isolate min-h-[250px] overflow-hidden rounded-3xl bg-gradient-to-br from-blue-800 via-blue-700 to-sky-600 shadow-sm sm:min-h-[320px] lg:min-h-[350px]">
                <div aria-hidden="true" className="absolute -left-14 -top-16 size-64 rounded-full border border-white/15" />
                <div aria-hidden="true" className="absolute -left-3 top-0 size-44 rounded-full border border-white/10" />
                <div aria-hidden="true" className="absolute bottom-[-6rem] left-[28%] size-72 rounded-full bg-cyan-300/15 blur-3xl" />
                <div aria-hidden="true" className="absolute right-[42%] top-10 size-28 rounded-full bg-white/10 blur-2xl" />

                <div className="relative z-10 flex min-h-[250px] items-center px-5 py-8 sm:min-h-[320px] sm:px-9 lg:min-h-[350px] lg:px-12">
                    <div className="max-w-xl text-right text-white">
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm sm:text-xs">
                            <Sparkles aria-hidden="true" className="size-3.5" />
                            فروشگاه آنلاین NOVA
                        </span>
                        <h1 className="mt-4 text-2xl font-black leading-relaxed sm:text-4xl lg:text-[2.75rem]">
                            خرید ساده و مطمئن از NOVA
                        </h1>
                        <p className="mt-2 max-w-lg text-sm leading-7 text-blue-50 sm:text-base">
                            محصولات فروشگاه را ببینید و متناسب با نیازتان انتخاب کنید.
                        </p>
                        <Link
                            href="/products?sort=newest"
                            className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-blue-800 shadow-sm transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/35"
                        >
                            مشاهدهٔ جدیدترین محصولات
                            <ArrowLeft aria-hidden="true" className="size-4" />
                        </Link>
                    </div>
                </div>

                <div aria-hidden="true" className="absolute bottom-7 left-8 hidden -rotate-12 text-white/20 sm:block">
                    <ArrowUpLeft className="size-24" strokeWidth={1} />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
                <Link
                    href="/products"
                    className="group relative min-h-[130px] overflow-hidden rounded-2xl bg-slate-900 p-4 text-white shadow-sm transition hover:shadow-md sm:min-h-[155px] lg:min-h-0"
                >
                    <div aria-hidden="true" className="absolute -left-8 -top-8 size-32 rounded-full bg-blue-500/25 blur-2xl transition group-hover:bg-blue-400/35" />
                    <div className="relative flex h-full flex-col justify-between">
                        <span className="text-xs font-semibold text-blue-200">کاتالوگ فروشگاه</span>
                        <div>
                            <h2 className="text-base font-black sm:text-lg">همهٔ محصولات</h2>
                            <p className="mt-1 text-xs text-slate-300">مرور محصولات NOVA</p>
                        </div>
                        <span className="mt-3 flex size-8 items-center justify-center rounded-full bg-white/10 transition group-hover:bg-white/20">
                            <ArrowLeft aria-hidden="true" className="size-4" />
                        </span>
                    </div>
                </Link>

                <Link
                    href="/products?sort=price_asc"
                    className="group relative min-h-[130px] overflow-hidden rounded-2xl bg-sky-50 p-4 text-sky-950 shadow-sm transition hover:shadow-md sm:min-h-[155px] lg:min-h-0"
                >
                    <div aria-hidden="true" className="absolute -left-8 -top-8 size-32 rounded-full bg-cyan-300/35 blur-2xl transition group-hover:bg-cyan-300/50" />
                    <div className="relative flex h-full flex-col justify-between">
                        <span className="text-xs font-semibold text-sky-800">مرتب‌سازی بر اساس قیمت</span>
                        <div>
                            <h2 className="text-base font-black sm:text-lg">ارزان‌ترین محصولات</h2>
                            <p className="mt-1 text-xs text-sky-800">مقایسهٔ آسان قیمت‌ها</p>
                        </div>
                        <span className="mt-3 flex size-8 items-center justify-center rounded-full bg-sky-950/10 transition group-hover:bg-sky-950/15">
                            <ArrowLeft aria-hidden="true" className="size-4" />
                        </span>
                    </div>
                </Link>
            </div>
        </section>
    );
}
