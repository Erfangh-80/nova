"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/features/auth/hooks/use-auth";
import { Menu, Store } from "lucide-react";

import { AccountSidebar } from "./account-sidebar";
import { AccountTopbar } from "./account-topbar";

export function AccountLayout({ children }: { children: ReactNode }) {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const session = useSession();
    const router = useRouter();

    useEffect(() => {
        if (session.isSuccess && !session.data) router.replace("/login");
    }, [router, session.data, session.isSuccess]);

    if (session.isError) {
        return <main dir="rtl" className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-xl font-bold">بررسی نشست انجام نشد</h1><p className="mt-2 text-sm text-slate-500">سرویس موقتاً پاسخ‌گو نیست. دوباره تلاش کنید.</p><button onClick={() => void session.refetch()} className="mt-4 rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white">تلاش دوباره</button></div></main>;
    }

    if (session.isPending || !session.data) {
        return <main dir="rtl" className="grid min-h-screen place-items-center p-6 text-sm text-slate-500" role="status">در حال بررسی نشست کاربری...</main>;
    }

    return (
        <div dir="rtl" className="min-h-screen bg-[#f6f7f9] text-slate-900 dark:bg-[#0f1117] dark:text-slate-100">
            <Suspense fallback={<AccountSidebarFallback collapsed={collapsed} mobileOpen={mobileOpen} />}>
                <AccountSidebar
                    collapsed={collapsed}
                    mobileOpen={mobileOpen}
                    onToggle={() => setCollapsed((value) => !value)}
                    onClose={() => setMobileOpen(false)}
                />
            </Suspense>
            <div className={`min-h-screen transition-[margin] duration-200 ${collapsed ? "lg:mr-[88px]" : "lg:mr-[270px]"}`}>
                <Suspense fallback={<AccountTopbarFallback onMenuClick={() => setMobileOpen(true)} />}>
                    <AccountTopbar onMenuClick={() => setMobileOpen(true)} />
                </Suspense>
                <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
                    <Suspense fallback={<AccountContentFallback />}>
                        {children}
                    </Suspense>
                </main>
            </div>
        </div>
    );
}

function AccountSidebarFallback({ collapsed, mobileOpen }: { collapsed: boolean; mobileOpen: boolean }) {
    return (
        <aside
            aria-hidden="true"
            className={`fixed inset-y-0 right-0 z-50 flex w-[270px] flex-col border-l border-slate-200 bg-white transition-all duration-200 dark:border-white/[0.07] dark:bg-[#171923] ${collapsed ? "lg:w-[88px]" : "lg:w-[270px]"} ${mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}
        >
            <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-slate-100 px-5 dark:border-white/[0.06]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-2xl font-black text-rose-500 dark:bg-rose-500/10">N</span>
                <span className={collapsed ? "lg:hidden" : ""}>
                    <span className="block text-lg font-black tracking-[0.18em]">NOVA</span>
                    <span className="block text-[11px] text-slate-400">پنل کاربری</span>
                </span>
            </div>
            <div className={`mx-4 mt-5 flex h-[68px] shrink-0 items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/[0.035] ${collapsed ? "lg:justify-center lg:px-2" : ""}`}>
                <span className="h-11 w-11 shrink-0 rounded-full bg-slate-200 dark:bg-slate-700" />
                <span className={`flex-1 space-y-2 ${collapsed ? "lg:hidden" : ""}`}>
                    <span className="block h-3 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
                    <span className="block h-2.5 w-1/2 rounded bg-slate-100 dark:bg-white/[0.06]" />
                </span>
            </div>
            <nav className="mt-5 flex-1 space-y-1 px-3">
                <span className={`mb-3 block h-3 w-20 rounded bg-slate-100 dark:bg-white/[0.06] ${collapsed ? "lg:hidden" : ""}`} />
                {Array.from({ length: 6 }, (_, index) => (
                    <span key={index} className="block h-12 rounded-xl bg-slate-50 dark:bg-white/[0.025]" />
                ))}
            </nav>
            <div className="h-[73px] shrink-0 border-t border-slate-100 p-3 dark:border-white/[0.06]">
                <span className="block h-12 rounded-xl bg-rose-50 dark:bg-rose-500/[0.06]" />
            </div>
        </aside>
    );
}

function AccountTopbarFallback({ onMenuClick }: { onMenuClick: () => void }) {
    return (
        <header aria-hidden="false" className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8 dark:border-white/[0.06] dark:bg-[#11131b]/95">
            <div className="flex min-w-0 items-center gap-3">
                <button onClick={onMenuClick} aria-label="باز کردن منو" className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden dark:border-white/10 dark:text-slate-300">
                    <Menu size={19} aria-hidden="true" />
                </button>
                <div className="min-w-0 space-y-2">
                    <span className="block h-2.5 w-28 rounded bg-slate-100 dark:bg-white/[0.06]" />
                    <span className="block h-4 w-24 rounded bg-slate-200 dark:bg-white/10" />
                </div>
            </div>
            <div className="flex items-center gap-2">
                <Link href="/" aria-label="بازگشت به فروشگاه" title="بازگشت به فروشگاه" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-2.5 text-sm font-semibold text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:px-3 dark:border-white/10 dark:text-slate-300">
                    <Store aria-hidden="true" size={18} />
                    <span className="hidden sm:inline">فروشگاه</span>
                </Link>
                <span className="hidden h-10 w-10 rounded-xl border border-slate-200 sm:block dark:border-white/10" />
                <span className="h-10 w-10 rounded-xl border border-slate-200 dark:border-white/10" />
                <span className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
            </div>
        </header>
    );
}

function AccountContentFallback() {
    return (
        <div role="status" aria-label="در حال بارگذاری محتوای حساب" className="space-y-5">
            <span className="sr-only">در حال بارگذاری...</span>
            <section aria-hidden="true" className="min-h-28 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="h-5 w-40 rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="mt-3 h-3 w-64 max-w-full rounded bg-slate-100 dark:bg-white/[0.06]" />
            </section>
            <section aria-hidden="true" className="min-h-56 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="h-5 w-36 rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="mt-6 space-y-4">
                    <div className="h-12 rounded-xl bg-slate-50 dark:bg-white/[0.025]" />
                    <div className="h-12 rounded-xl bg-slate-50 dark:bg-white/[0.025]" />
                    <div className="h-12 rounded-xl bg-slate-50 dark:bg-white/[0.025]" />
                </div>
            </section>
            <section aria-hidden="true" className="grid min-h-36 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-white dark:border-white/[0.07] dark:bg-[#171923]" />
                <div className="rounded-2xl border border-slate-200/80 bg-white dark:border-white/[0.07] dark:bg-[#171923]" />
            </section>
        </div>
    );
}
