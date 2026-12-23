"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
export function VerifyEmailView(){
 const params=useSearchParams();const token=params.get("token")??"";const [state,setState]=useState<"idle"|"loading"|"success"|"error">("idle");
 async function verify(){setState("loading");try{await getBrowserApiClient().post<ApiSchemas["EmailVerifiedResponse"],ApiSchemas["VerifyEmailRequest"]>("/users/email-verification/verify",{body:{token}});setState("success");}catch{setState("error");}}
 return <main className="mx-auto max-w-xl px-4 py-16"><section className="rounded-2xl border border-border bg-card p-6 text-center"><h1 className="text-xl font-extrabold">تأیید ایمیل</h1><p className="mt-3 text-sm leading-7 text-muted-foreground">برای تأیید نشانی ایمیل، پیوند دریافتی را باز کنید.</p>{token?<button disabled={state==="loading"||state==="success"} onClick={()=>void verify()} className="mt-5 h-11 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground">{state==="loading"?"در حال بررسی...":state==="success"?"ایمیل تأیید شد":"تأیید ایمیل"}</button>:<p className="mt-4 text-sm text-rose-600">توکن تأیید در پیوند موجود نیست.</p>}{state==="error"&&<p role="alert" className="mt-4 text-sm text-rose-600">توکن نامعتبر، منقضی یا مصرف‌شده است؛ از حساب خود درخواست پیوند تازه کنید.</p>}</section></main>;
}
