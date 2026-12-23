"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, LayoutDashboard, Package, PanelRightClose, PanelRightOpen, ShoppingCart, Tags, Users, X } from "lucide-react";
import { useSession } from "@/features/auth/hooks/use-auth";

const items = [
    { label: "نمای کلی", href: "/admin", icon: LayoutDashboard },
    { label: "سفارش‌ها", href: "/admin/orders", icon: ShoppingCart },
    { label: "محصولات", href: "/admin/products", icon: Package },
    { label: "دسته‌بندی‌ها", href: "/admin/categories", icon: Tags },
    { label: "کاربران", href: "/admin/users", icon: Users },
];

export function AdminSidebar({ collapsed, mobileOpen, onToggle, onClose }: { collapsed: boolean; mobileOpen: boolean; onToggle: () => void; onClose: () => void }) {
    const pathname = usePathname();
    const { data: user } = useSession();
    const initial = user?.email?.charAt(0).toUpperCase() ?? "N";
    return <>
        {mobileOpen ? <button type="button" aria-label="بستن منوی مدیریت" onClick={onClose} className="fixed inset-0 z-40 bg-black/35 lg:hidden" /> : null}
        <aside aria-label="ناوبری مدیریت" className={`fixed inset-y-0 right-0 z-50 flex w-[270px] flex-col border-l border-slate-200 bg-white transition-all duration-200 dark:border-white/[0.07] dark:bg-[#171923] ${collapsed ? "lg:w-[88px]" : "lg:w-[270px]"} ${mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}>
            <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-5 dark:border-white/[0.06]">
                <Link href="/admin" onClick={onClose} className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-2xl font-black text-rose-500 dark:bg-rose-500/10">N</span>
                    <span className={collapsed ? "lg:hidden" : ""}><span className="block text-lg font-black tracking-[0.18em]">NOVA</span><span className="block text-[11px] text-slate-400">مدیریت فروشگاه</span></span>
                </Link>
                <button type="button" onClick={onClose} aria-label="بستن منو" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-white/5"><X size={18} /></button>
                <button type="button" onClick={onToggle} aria-label="تغییر اندازه منو" className="hidden rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:block dark:hover:bg-white/5">{collapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}</button>
            </div>
            <div className={`mx-4 mt-5 flex h-[68px] shrink-0 items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/[0.035] ${collapsed ? "lg:justify-center lg:px-2" : ""}`}>
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600 dark:bg-slate-700 dark:text-white">{initial}<span aria-hidden="true" className="absolute bottom-0 left-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-400 dark:border-[#171923]" /></span>
                <span className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}><span dir="ltr" className="block truncate text-right text-sm font-bold">{user?.email ?? "حساب کاربری"}</span><span className="mt-1 block text-xs text-slate-400">پنل مدیریت</span></span>
            </div>
            <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3">
                <p className={`mb-3 px-3 text-[11px] font-semibold text-slate-400 ${collapsed ? "lg:hidden" : ""}`}>مدیریت فروشگاه</p>
                {items.map(({ label, href, icon: Icon }) => {
                    const active = href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
                    return <Link key={href} href={href} onClick={onClose} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined} className={`group flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${collapsed ? "lg:justify-center lg:px-0" : ""} ${active ? "bg-rose-50 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.045] dark:hover:text-white"}`}>
                        <Icon size={19} aria-hidden="true" /><span className={collapsed ? "lg:hidden" : ""}>{label}</span><ChevronLeft size={15} aria-hidden="true" className={`mr-auto ${collapsed ? "lg:hidden" : ""} ${active ? "text-rose-400" : "text-slate-300"}`} />
                    </Link>;
                })}
            </nav>
            <div className="border-t border-slate-100 p-3 dark:border-white/[0.06]"><Link href="/" onClick={onClose} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.045] ${collapsed ? "lg:justify-center lg:px-0" : ""}`}><ChevronLeft size={19} aria-hidden="true"/><span className={collapsed ? "lg:hidden" : ""}>بازگشت به فروشگاه</span></Link></div>
        </aside>
    </>;
}
