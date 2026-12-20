"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    CheckCircle2,
    Mail,
    UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { PasswordInput } from "@/features/auth/components/password-input";
import {
    useLogin,
    useRegister,
} from "@/features/auth/hooks/use-auth";
import { ApiError } from "@/lib/api/errors";

type AuthMode = "login" | "register";

type AuthFormProps = {
    mode: AuthMode;
};

type FieldErrors = {
    email?: string;
    password?: string;
};

function getFormErrorMessage(error: ApiError): string {
    if (error.code === "INVALID_CREDENTIALS") {
        return "ایمیل یا رمز عبور نادرست است.";
    }

    if (error.code === "EMAIL_ALREADY_EXISTS") {
        return "این ایمیل قبلاً ثبت شده است.";
    }

    if (error.formErrors.length > 0) {
        return error.formErrors[0]!;
    }

    if (error.code === "VALIDATION_ERROR") {
        return "اطلاعات وارد شده معتبر نیست.";
    }

    if (error.code === "SESSION_EXPIRED") {
        return "نشست شما منقضی شده است. دوباره وارد شوید.";
    }

    if (error.code === "INVALID_ORIGIN") {
        return "درخواست از مبدأ نامعتبر ارسال شده است. صفحه را تازه‌سازی کنید.";
    }

    if (error.code === "UPSTREAM_ERROR" || error.status >= 500) {
        return "سرویس موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.";
    }

    if (error.status === 0) {
        return "اتصال به سرور برقرار نشد. دوباره تلاش کنید.";
    }

    return "ورود یا ثبت‌نام انجام نشد. اطلاعات را بررسی و دوباره تلاش کنید.";
}

export function AuthForm({ mode }: AuthFormProps) {
    const isLogin = mode === "login";
    const router = useRouter();
    const login = useLogin();
    const register = useRegister();

    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState("");
    const submissionInFlight = useRef(false);

    const isSubmitting = login.isPending || register.isPending;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submissionInFlight.current || isSubmitting) return;
        if (!event.currentTarget.reportValidity()) return;

        submissionInFlight.current = true;
        setFieldErrors({});
        setFormError("");

        const formData = new FormData(event.currentTarget);
        const credentials = {
            email: String(formData.get("email") ?? "").trim(),
            password: String(formData.get("password") ?? ""),
        };

        try {
            if (isLogin) {
                await login.mutateAsync(credentials);
            } else {
                await register.mutateAsync(credentials);
            }

            router.push("/account");
            router.refresh();
        } catch (error) {
            if (error instanceof ApiError) {
                const emailError = error.fieldErrors.email?.[0];
                const passwordError = error.fieldErrors.password?.[0];

                setFieldErrors({
                    email: emailError,
                    password: passwordError,
                });

                if (!emailError && !passwordError) {
                    setFormError(getFormErrorMessage(error));
                } else if (error.formErrors.length > 0) {
                    setFormError(error.formErrors[0]!);
                }
            } else {
                setFormError("خطایی رخ داد. دوباره تلاش کنید.");
            }
        } finally {
            submissionInFlight.current = false;
        }
    }

    return (
        <>
            <div className="mb-7 flex items-center gap-2 lg:hidden">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <UserRound className="size-5" />
                </span>
                <span className="text-xl font-black">NOVA</span>
            </div>

            <div>
                <h1 className="text-2xl font-black sm:text-3xl">
                    {isLogin ? "خوش برگشتی!" : "ساخت حساب کاربری"}
                </h1>

                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {isLogin
                        ? "برای ورود به حساب کاربری، اطلاعاتت را وارد کن."
                        : "حساب کاربری بساز و خرید راحت‌تری را تجربه کن."}
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-7 space-y-5"
            >
                <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-semibold">
                        آدرس ایمیل
                    </label>

                    <div className="relative">
                        <Mail className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            dir="ltr"
                            placeholder="you@example.com"
                            maxLength={254}
                            required
                            aria-invalid={Boolean(fieldErrors.email)}
                            aria-describedby={
                                fieldErrors.email ? "email-error" : undefined
                            }
                            className="h-12 rounded-xl pr-10 text-left placeholder:text-left"
                        />
                    </div>

                    {fieldErrors.email ? (
                        <p
                            id="email-error"
                            role="alert"
                            className="text-xs leading-6 text-destructive"
                        >
                            {fieldErrors.email}
                        </p>
                    ) : null}
                </div>

                <PasswordInput
                    id="password"
                    label="رمز عبور"
                    autoComplete={
                        isLogin ? "current-password" : "new-password"
                    }
                    minLength={isLogin ? 1 : 8}
                    maxLength={128}
                    error={fieldErrors.password}
                />

                {!isLogin && (
                    <p className="text-xs leading-6 text-muted-foreground">
                        رمز عبور باید حداقل ۸ کاراکتر داشته باشد.
                    </p>
                )}

                <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-12 w-full rounded-xl text-sm font-bold shadow-md shadow-primary/15"
                >
                    {isSubmitting
                        ? "لطفاً صبر کن..."
                        : isLogin
                          ? "ورود به حساب کاربری"
                          : "ساخت حساب کاربری"}

                    <ArrowLeft className="mr-1 size-4" />
                </Button>

                {formError && (
                    <p
                        role="alert"
                        className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs leading-6 text-destructive"
                    >
                        {formError}
                    </p>
                )}
            </form>

            <div className="my-6 flex items-center gap-3">
                <Separator className="flex-1" />
                <span className="text-xs text-muted-foreground">
                    خرید مطمئن با NOVA
                </span>
                <Separator className="flex-1" />
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="size-4 text-emerald-600" />
                اطلاعاتت فقط برای مدیریت حساب کاربری استفاده می‌شود.
            </div>

            <p className="mt-7 text-center text-sm text-muted-foreground">
                {isLogin ? "هنوز حساب نداری؟" : "قبلاً ثبت‌نام کرده‌ای؟"}{" "}
                <Link
                    href={isLogin ? "/register" : "/login"}
                    className="font-bold text-primary hover:underline"
                >
                    {isLogin ? "ثبت‌نام کن" : "وارد شو"}
                </Link>
            </p>
        </>
    );
}
