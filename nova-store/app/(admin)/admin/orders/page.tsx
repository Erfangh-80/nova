import { ClipboardCheck } from "lucide-react";
import { OrderStatusForm } from "@/features/admin/components/order-status-form";

export default function AdminOrdersPage() {
    return <section className="space-y-5">
        <header className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923] sm:p-6">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><ClipboardCheck aria-hidden="true" className="size-5" /></span>
            <div><h2 className="text-lg font-extrabold">عملیات سفارش‌ها</h2><p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">به‌روزرسانی وضعیت سفارش با شناسه؛ دسترسی به فهرست سفارش‌ها در API مدیریت موجود نیست.</p></div>
        </header>
        <OrderStatusForm />
    </section>;
}
