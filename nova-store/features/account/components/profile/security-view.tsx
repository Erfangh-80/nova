"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";

export function SecurityView() {
    const [show, setShow] = useState(false); const [current, setCurrent] = useState(""); const [next, setNext] = useState(""); const [confirm, setConfirm] = useState(""); const [notice, setNotice] = useState("");
    function submit(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); if (next.length < 8) { setNotice("رمز عبور جدید باید حداقل ۸ کاراکتر داشته باشد."); return; } if (next !== confirm) { setNotice("تکرار رمز عبور با رمز جدید یکسان نیست."); return; } setNotice("اعتبارسنجی نمایشی انجام شد؛ برای تغییر واقعی باید به API متصل شود."); }
    return <div className="space-y-5">
        <Link href="/account/profile" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-rose-500"><ArrowRight size={16} /> بازگشت به اطلاعات حساب</Link>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><ShieldCheck size={20} /></span><div><h2 className="text-lg font-extrabold">امنیت حساب</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">برای محافظت از حساب، رمز عبور خود را به‌روز نگه دارید.</p></div></div></section>
        <form onSubmit={submit} className="max-w-2xl space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
            <h3 className="font-bold">تغییر رمز عبور</h3><PasswordField label="رمز عبور فعلی" value={current} onChange={setCurrent} show={show} toggle={() => setShow(v => !v)} /><PasswordField label="رمز عبور جدید" value={next} onChange={setNext} show={show} toggle={() => setShow(v => !v)} /><PasswordField label="تکرار رمز عبور جدید" value={confirm} onChange={setConfirm} show={show} toggle={() => setShow(v => !v)} />
            <p className="text-xs leading-6 text-slate-400">رمز عبور جدید باید حداقل ۸ کاراکتر داشته باشد. از ترکیب حروف و اعداد استفاده کنید.</p>
            {notice && <p className={`rounded-xl px-4 py-3 text-sm ${notice.startsWith("اعتبار") ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"}`}>{notice}</p>}
            <button className="inline-flex h-11 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600"><LockKeyhole size={16} /> ثبت رمز عبور جدید</button>
        </form>
    </div>;
}
function PasswordField({ label, value, onChange, show, toggle }: { label: string; value: string; onChange: (v: string) => void; show: boolean; toggle: () => void }) { return <label className="block space-y-2 text-sm"><span className="text-slate-600 dark:text-slate-300">{label}</span><span className="relative block"><input type={show ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 pl-11 outline-none focus:border-rose-300 dark:border-white/10" /><button type="button" onClick={toggle} aria-label="نمایش یا مخفی کردن رمز" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label> }