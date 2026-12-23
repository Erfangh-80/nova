"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Store } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const titles: Record<string, string> = {
    "/admin": "نمای کلی",
    "/admin/orders": "مدیریت سفارش‌ها",
    "/admin/products": "مدیریت محصولات",
    "/admin/categories": "مدیریت دسته‌بندی‌ها",
    "/admin/users": "مدیریت کاربران",
};

export function AdminTopbar({ onMenuClick }: { onMenuClick: () => void }) {
    const pathname = usePathname();
    const title = titles[pathname] ?? "مدیریت فروشگاه";
    return <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8 dark:border-white/[0.06] dark:bg-[#11131b]/95">
        <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={onMenuClick} aria-label="باز کردن منوی مدیریت" className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden dark:border-white/10 dark:text-slate-300"><Menu size={19} aria-hidden="true" /></button>
            <div className="min-w-0"><p className="text-xs text-slate-400">مدیریت فروشگاه / <span className="text-slate-500 dark:text-slate-300">{title}</span></p><h1 className="mt-1 truncate text-base font-bold sm:text-lg">{title}</h1></div>
        </div>
        <div className="flex items-center gap-2"><Link href="/" aria-label="بازگشت به فروشگاه" className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"><Store size={17} aria-hidden="true"/><span className="hidden sm:inline">فروشگاه</span></Link><ThemeToggle /></div>
    </header>;
}
