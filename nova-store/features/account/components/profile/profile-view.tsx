"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, ShieldCheck, UserRound } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import { useSession } from "@/features/auth/hooks/use-auth";
import type { ApiSchemas } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

export function ProfileView() {
    const session = useSession();
    const queryClient = useQueryClient();
    const [form, setForm] = useState<ApiSchemas["UpdateProfileRequest"]>({});
    const [lastSavedProfile, setLastSavedProfile] = useState<ApiSchemas["ProfileUser"] | null>(null);
    const profile = useQuery({
        queryKey: queryKeys.account.profile(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["PublicUserResponse"]>("/users/me")).data.data,
        enabled: Boolean(session.data),
    });
    const mutation = useMutation({
        mutationFn: () => getBrowserApiClient().patch<ApiSchemas["UpdateProfileResponse"], ApiSchemas["UpdateProfileRequest"]>(
            "/users/me",
            { body: Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== "" || key === "address")) as ApiSchemas["UpdateProfileRequest"] },
        ),
        onSuccess: async (response) => {
            setLastSavedProfile(response.data.user);
            setForm({});
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.auth.session() }),
                queryClient.invalidateQueries({ queryKey: queryKeys.account.profile() }),
            ]);
        },
    });
    const verifyEmail = useMutation({
        mutationFn: () => getBrowserApiClient().post<ApiSchemas["EmailVerificationRequestResponse"]>("/users/me/email-verification"),
    });

    const field = (name: keyof ApiSchemas["UpdateProfileRequest"], label: string) => (
        <label key={name} className="block space-y-2 text-sm">
            <span className="text-slate-600 dark:text-slate-300">{label}</span>
            <input
                type={name === "email" ? "email" : "text"}
                dir={name === "email" || name === "phone" || name === "nationalCode" || name === "postalCode" ? "ltr" : undefined}
                inputMode={name === "phone" || name === "nationalCode" || name === "postalCode" ? "numeric" : undefined}
                maxLength={name === "email" ? 255 : name === "nationalCode" || name === "postalCode" ? 10 : name === "phone" ? 11 : name === "address" ? 500 : 100}
                pattern={name === "phone" ? "09[0-9]{9}" : name === "nationalCode" || name === "postalCode" ? "[0-9]{10}" : undefined}
                value={form[name] ?? ""}
                onChange={(event) => setForm({ ...form, [name]: event.target.value })}
                className="h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 dark:border-white/10"
            />
        </label>
    );

    return <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]">
            <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><UserRound size={20} /></span>
                <div><h2 className="text-lg font-extrabold">اطلاعات حساب</h2><p className="mt-1 text-sm text-slate-500">اطلاعات موجود از حساب احراز هویت‌شده شما.</p></div>
            </div>
            <p className="mt-4 text-sm" dir="ltr">{profile.isPending ? "در حال بارگیری..." : profile.data?.email ?? "نشست فعال نیست"}</p>
            {profile.isError && <p role="alert" className="mt-2 text-sm text-rose-600">دریافت اطلاعات حساب ناموفق بود.</p>}
            {lastSavedProfile && <dl className="mt-4 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2 dark:border-white/10">
                <ProfileValue label="نام" value={lastSavedProfile.firstName} />
                <ProfileValue label="نام خانوادگی" value={lastSavedProfile.lastName} />
                <ProfileValue label="شماره موبایل" value={lastSavedProfile.phone} />
                <ProfileValue label="کد ملی" value={lastSavedProfile.nationalCode} />
                <ProfileValue label="کد پستی" value={lastSavedProfile.postalCode} />
                <ProfileValue label="نشانی" value={lastSavedProfile.address} />
                <ProfileValue label="تأیید ایمیل" value={lastSavedProfile.emailVerifiedAt ? "تأیید شده" : "تأیید نشده"} />
            </dl>}
        </section>

        <form onSubmit={(event) => { event.preventDefault(); mutation.mutate(); }} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]">
            <p className="text-sm leading-6 text-slate-500">API فعلی GET /users/me فقط ایمیل، شناسه و تاریخ ساخت حساب را برمی‌گرداند؛ مقدارهای دیگر را نمی‌توان از آن پیش‌پر کرد. فیلدهای زیر فقط پس از تغییر به‌روزرسانی می‌شوند.</p>
            <div className="grid gap-4 sm:grid-cols-2">{field("firstName", "نام")}{field("lastName", "نام خانوادگی")}{field("email", "ایمیل")}{field("phone", "شماره موبایل")}{field("nationalCode", "کد ملی")}{field("postalCode", "کد پستی")}{field("address", "نشانی")}</div>
            {mutation.isSuccess && <p role="status" className="text-sm text-emerald-600">اطلاعات ذخیره شد.</p>}
            {mutation.isError && <p role="alert" className="text-sm text-rose-600">ذخیره اطلاعات ناموفق بود.</p>}
            <div className="flex flex-wrap justify-between gap-3 border-t pt-4 dark:border-white/10">
                <div className="flex flex-wrap gap-3">
                    <Link href="/account/profile/security" className="inline-flex items-center gap-2 text-sm text-slate-500"><ShieldCheck size={17} />امنیت حساب</Link>
                    <button type="button" disabled={verifyEmail.isPending} onClick={() => verifyEmail.mutate()} className="text-sm text-rose-600 disabled:opacity-50">{verifyEmail.isPending ? "در حال ارسال..." : "ارسال پیوند تأیید ایمیل"}</button>
                </div>
                <button disabled={Object.keys(form).length === 0 || mutation.isPending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white disabled:opacity-50"><Save size={16} />{mutation.isPending ? "در حال ذخیره..." : "ذخیره تغییرات"}</button>
            </div>
            {verifyEmail.isSuccess && <p role="status" className="text-sm text-emerald-600">درخواست پیوند تأیید ارسال شد.</p>}
            {verifyEmail.isError && <p role="alert" className="text-sm text-rose-600">ارسال ناموفق بود؛ ممکن است ایمیل قبلاً تأیید شده باشد.</p>}
        </form>
    </div>;
}

function ProfileValue({ label, value }: { label: string; value: string | null }) {
    return <div><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words">{value || "—"}</dd></div>;
}
