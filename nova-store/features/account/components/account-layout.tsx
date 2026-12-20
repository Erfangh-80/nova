"use client";
import { useState, type ReactNode } from "react";
import { AccountSidebar } from "./account-sidebar";
import { AccountTopbar } from "./account-topbar";

export function AccountLayout({ children }: { children: ReactNode }) {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div dir="rtl" className="min-h-screen bg-[#f6f7f9] text-slate-900 dark:bg-[#0f1117] dark:text-slate-100">
            <AccountSidebar collapsed={collapsed} mobileOpen={mobileOpen} onToggle={() => setCollapsed(v => !v)} onClose={() => setMobileOpen(false)} />
            <div className={`min-h-screen transition-[margin] duration-200 ${collapsed ? "lg:mr-[88px]" : "lg:mr-[270px]"}`}>
                <AccountTopbar onMenuClick={() => setMobileOpen(true)} />
                <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
            </div>
        </div>
    );
}