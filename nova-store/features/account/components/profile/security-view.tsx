"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { clearQueryCache } from "@/lib/query/client";
import { queryKeys } from "@/lib/query/keys";

export function SecurityView() {
    const queryClient = useQueryClient();
    const [show, setShow] = useState(false); const [form, setForm] = useState<ApiSchemas["ChangePasswordRequest"]>({currentPassword:"",newPassword:"",confirmNewPassword:""});
    const mutation = useMutation({
        mutationFn: () => getBrowserApiClient().patch("/users/me/password", { body: form }),
        onSuccess: () => {
            setForm({currentPassword:"",newPassword:"",confirmNewPassword:""});
            clearQueryCache(queryClient);
            queryClient.setQueryData(queryKeys.auth.session(), null);
        },
    });
    return <div className="space-y-5"><Link href="/account/profile" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-rose-500"><ArrowRight size={16}/>بازگشت به اطلاعات حساب</Link><section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]"><div className="flex items-center gap-3"><ShieldCheck className="text-rose-500"/><div><h2 className="text-lg font-extrabold">امنیت حساب</h2><p className="mt-1 text-sm text-slate-500">تغییر رمز عبور حساب شما از طریق سرویس انجام می‌شود.</p></div></div></section><form onSubmit={e=>{e.preventDefault();mutation.mutate();}} className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]"><h3 className="font-bold">تغییر رمز عبور</h3>{(["currentPassword","newPassword","confirmNewPassword"] as const).map((key,i)=><label key={key} className="block space-y-2 text-sm"><span>{["رمز عبور فعلی","رمز عبور جدید","تکرار رمز عبور جدید"][i]}</span><span className="relative block"><input required minLength={key==="currentPassword"?1:8} maxLength={128} type={show?"text":"password"} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} className="h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 pl-11 dark:border-white/10"/><button type="button" onClick={()=>setShow(!show)} aria-label="نمایش یا مخفی کردن رمز" className="absolute left-3 top-1/2 -translate-y-1/2">{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>)}{mutation.isSuccess&&<p role="status" className="text-sm text-emerald-600">رمز عبور تغییر کرد و برای امنیت، نشست‌های قبلی بسته شدند. دوباره وارد شوید.</p>}{mutation.isError&&<p role="alert" className="text-sm text-rose-600">تغییر رمز انجام نشد؛ رمز فعلی و تطابق رمز جدید را بررسی کنید.</p>}<button disabled={mutation.isPending} className="inline-flex h-11 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white"><LockKeyhole size={16}/>{mutation.isPending?"در حال ثبت...":"ثبت رمز عبور جدید"}</button></form></div>;
}
