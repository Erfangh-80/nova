"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Menu, Search, Store } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const titles: Record<string, string> = { "/account": "پیشخوان", "/account/orders": "سفارش‌های من", "/account/wishlist": "علاقه‌مندی‌ها", "/account/addresses": "آدرس‌های من", "/account/profile": "اطلاعات حساب", "/account/profile/security": "امنیت حساب" };

export function AccountTopbar({ onMenuClick }: { onMenuClick: () => void }) {
    const pathname = usePathname();
    const title = titles[pathname] ?? (pathname.startsWith("/account/orders/") ? "جزئیات سفارش" : "حساب کاربری");
    return <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8 dark:border-white/[0.06] dark:bg-[#11131b]/95">
        <div className="flex min-w-0 items-center gap-3">
            <button onClick={onMenuClick} aria-label="باز کردن منو" className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden dark:border-white/10 dark:text-slate-300"><Menu size={19} /></button>
            <div className="min-w-0"><p className="text-xs text-slate-400">حساب کاربری / <span className="text-slate-500 dark:text-slate-300">{title}</span></p><h1 className="mt-1 truncate text-base font-bold sm:text-lg">{title}</h1></div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
            <Link href="/" aria-label="بازگشت به فروشگاه" title="بازگشت به فروشگاه" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:px-3 dark:border-white/10 dark:text-slate-300 dark:hover:bg-rose-500/10">
                <Store aria-hidden="true" size={18} />
                <span className="hidden sm:inline">فروشگاه</span>
            </Link>
            <Link href="/search" aria-label="جستجو" className="hidden rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50 sm:inline-flex dark:border-white/10 dark:hover:bg-white/5"><Search size={18} /></Link>
            <ThemeToggle />
        </div>
    </header>;
}