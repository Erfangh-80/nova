import Link from "next/link";
import type { ReactNode } from "react";
import { LayoutDashboard, Package, ShoppingCart, Tags, Users } from "lucide-react";

const links = [
    { href: "/admin", label: "نمای کلی", Icon: LayoutDashboard },
    { href: "/admin/orders", label: "سفارش‌ها", Icon: ShoppingCart },
    { href: "/admin/products", label: "محصولات", Icon: Package },
    { href: "/admin/categories", label: "دسته‌بندی‌ها", Icon: Tags },
    { href: "/admin/users", label: "کاربران", Icon: Users },
];

export function AdminShell({ children }: { children: ReactNode }) {
    return <main dir="rtl" className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 dark:bg-[#101116] dark:text-slate-100 sm:px-8">
        <div className="mx-auto max-w-7xl">
            <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
                <div><p className="text-xs font-semibold tracking-[0.2em] text-rose-500">NOVA STORE</p><h1 className="mt-1 text-2xl font-extrabold">پنل مدیریت</h1></div>
                <Link href="/" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold dark:border-white/10 dark:bg-white/5">بازگشت به فروشگاه</Link>
            </header>
            <nav aria-label="منوی مدیریت" className="mb-6 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 dark:border-white/10 dark:bg-[#171923]">
                {links.map(({ href, label, Icon }) => <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-500/10"><Icon size={16} />{label}</Link>)}
            </nav>
            {children}
        </div>
    </main>;
}
