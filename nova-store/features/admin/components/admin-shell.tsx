"use client";

import { useState, type ReactNode } from "react";
import { AdminSidebar } from "@/features/admin/components/admin-sidebar";
import { AdminTopbar } from "@/features/admin/components/admin-topbar";

export function AdminShell({ children }: { children: ReactNode }) {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    return <div dir="rtl" className="min-h-screen bg-[#f6f7f9] text-slate-900 dark:bg-[#0f1117] dark:text-slate-100">
        <AdminSidebar collapsed={collapsed} mobileOpen={mobileOpen} onToggle={() => setCollapsed(value => !value)} onClose={() => setMobileOpen(false)} />
        <div className={`min-h-screen transition-[margin] duration-200 ${collapsed ? "lg:mr-[88px]" : "lg:mr-[270px]"}`}>
            <AdminTopbar onMenuClick={() => setMobileOpen(true)} />
            <main className="mx-auto w-full max-w-[1600px] space-y-5 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
    </div>;
}
