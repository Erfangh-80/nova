"use client";
import { useState } from "react";
import Link from "next/link";
import { Save, ShieldCheck, UserRound } from "lucide-react";

export function ProfileView() {
    const [form, setForm] = useState({ firstName: "محمد", lastName: "رضایی", phone: "09123456789", email: "mohammad@example.com", nationalCode: "" });
    const [saved, setSaved] = useState(false);
    function update(key: keyof typeof form, value: string) { setForm(old => ({ ...old, [key]: value })); setSaved(false); }
    return <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><UserRound size={20} /></span><div><h2 className="text-lg font-extrabold">اطلاعات حساب</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">اطلاعات شخصی خود را مشاهده و ویرایش کنید.</p></div></div></section>
        <form onSubmit={e => { e.preventDefault(); setSaved(true); }} className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نام" value={form.firstName} onChange={v => update("firstName", v)} /><Field label="نام خانوادگی" value={form.lastName} onChange={v => update("lastName", v)} />
                <Field label="شماره موبایل" value={form.phone} onChange={v => update("phone", v)} dir="ltr" /><Field label="ایمیل" value={form.email} onChange={v => update("email", v)} dir="ltr" type="email" />
                <Field label="کد ملی" value={form.nationalCode} onChange={v => update("nationalCode", v)} dir="ltr" placeholder="کد ملی خود را وارد کنید" />
            </div>
            {saved && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">تغییرات در این پیش‌نمایش ذخیره شد.</p>}
            <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center dark:border-white/[0.06]"><Link href="/account/profile/security" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-rose-500"><ShieldCheck size={17} /> مدیریت امنیت حساب</Link><button className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600"><Save size={16} /> ذخیره تغییرات</button></div>
        </form>
    </div>;
}
function Field({ label, value, onChange, dir = "rtl", type = "text", placeholder = "" }: { label: string; value: string; onChange: (v: string) => void; dir?: "rtl" | "ltr"; type?: string; placeholder?: string }) { return <label className="block space-y-2 text-sm"><span className="text-slate-600 dark:text-slate-300">{label}</span><input dir={dir} type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 outline-none transition focus:border-rose-300 focus:ring-2 focus:ring-rose-100 dark:border-white/10 dark:focus:ring-rose-500/10" /></label> }