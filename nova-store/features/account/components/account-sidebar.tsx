"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Heart, Package, MapPin, UserRound, ShieldCheck, LogOut, ChevronLeft, PanelRightClose, PanelRightOpen, X } from "lucide-react";
import { useLogout, useSession } from "@/features/auth/hooks/use-auth";

const items = [
    { label: "پیشخوان", href: "/account", icon: LayoutDashboard },
    { label: "سفارش‌های من", href: "/account/orders", icon: Package },
    { label: "علاقه‌مندی‌ها", href: "/account/wishlist", icon: Heart },
    { label: "آدرس‌ها", href: "/account/addresses", icon: MapPin },
    { label: "اطلاعات حساب", href: "/account/profile", icon: UserRound },
    { label: "امنیت حساب", href: "/account/profile/security", icon: ShieldCheck },
];

export function AccountSidebar({ collapsed, mobileOpen, onToggle, onClose }: { collapsed: boolean; mobileOpen: boolean; onToggle: () => void; onClose: () => void }) {
    const pathname = usePathname();
    const router = useRouter();
    const { data: user } = useSession();
    const logout = useLogout();
    const active = (href: string) => href === "/account/profile" ? pathname === href : href === "/account" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
    const initial = user?.email ? user.email.charAt(0).toUpperCase() : "N";

    function handleLogout() {
        logout.mutate(undefined, {
            onSettled: () => {
                onClose();
                router.replace("/login");
                router.refresh();
            },
        });
    }

    return <>
        {mobileOpen && <button aria-label="بستن منو" onClick={onClose} className="fixed inset-0 z-40 bg-black/35 lg:hidden" />}
        <aside className={`fixed inset-y-0 right-0 z-50 flex w-[270px] flex-col border-l border-slate-200 bg-white transition-all duration-200 dark:border-white/[0.07] dark:bg-[#171923] ${collapsed ? "lg:w-[88px]" : "lg:w-[270px]"} ${mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}>
            <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-5 dark:border-white/[0.06]">
                <Link href="/account" onClick={onClose} className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><span className="text-2xl font-black">N</span></span>
                    <span className={collapsed ? "lg:hidden" : ""}><span className="block text-lg font-black tracking-[0.18em]">NOVA</span><span className="block text-[11px] text-slate-400">پنل کاربری</span></span>
                </Link>
                <button onClick={onClose} aria-label="بستن" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"><X size={18} /></button>
                <button onClick={onToggle} aria-label="تغییر اندازه منو" className="hidden rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:block dark:hover:bg-white/5">{collapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}</button>
            </div>
            <div className={`mx-4 mt-5 flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/[0.035] ${collapsed ? "lg:justify-center lg:px-2" : ""}`}>
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600 dark:bg-slate-700 dark:text-white">{initial}<span className="absolute bottom-0 left-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-400 dark:border-[#171923]" /></div>
                <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}><p dir="ltr" className="truncate text-right text-sm font-bold">{user?.email ?? "حساب کاربری"}</p><p className="mt-1 text-xs text-slate-400">{user ? "کاربر NOVA" : "در حال بارگذاری..."}</p></div>
                <Link href="/account/profile" onClick={onClose} aria-label="ویرایش پروفایل" className={`rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-rose-500 dark:border-white/10 ${collapsed ? "lg:hidden" : ""}`}><UserRound size={16} /></Link>
            </div>
            <nav className="mt-5 flex-1 space-y-1 px-3">
                <p className={`mb-3 px-3 text-[11px] font-semibold text-slate-400 ${collapsed ? "lg:hidden" : ""}`}>حساب کاربری</p>
                {items.map(({ label, href, icon: Icon }) => <Link key={href} href={href} onClick={onClose} title={collapsed ? label : undefined} className={`group flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${collapsed ? "lg:justify-center lg:px-0" : ""} ${active(href) ? "bg-rose-50 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.045] dark:hover:text-white"}`}>
                    <Icon size={19} /><span className={collapsed ? "lg:hidden" : ""}>{label}</span><ChevronLeft size={15} className={`mr-auto ${collapsed ? "lg:hidden" : ""} ${active(href) ? "text-rose-400" : "text-slate-300"}`} />
                </Link>)}
            </nav>
            <div className="border-t border-slate-100 p-3 dark:border-white/[0.06]"><button onClick={handleLogout} disabled={logout.isPending} title={collapsed ? "خروج از حساب" : undefined} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-500/10 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}><LogOut size={19} /><span className={collapsed ? "lg:hidden" : ""}>{logout.isPending ? "در حال خروج..." : "خروج از حساب"}</span></button></div>
        </aside>
    </>;
}
