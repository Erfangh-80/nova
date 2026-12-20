import type { ReactNode } from "react";
import Link from "next/link";
import {
    CheckCircle2,
    PackageCheck,
    ShieldCheck,
    ShoppingBag,
} from "lucide-react";

type AuthLayoutProps = {
    children: ReactNode;
};

const benefits = [
    "دسترسی به سفارش‌ها و خریدهای قبلی",
    "پیگیری آسان وضعیت سفارش‌ها",
    "دسترسی به پیشنهادها و تخفیف‌های ویژه",
];

export function AuthLayout({ children }: AuthLayoutProps) {
    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-muted/40 px-4 py-24 sm:px-6 sm:py-28">
            <div className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-32 size-[28rem] rounded-full bg-emerald-500/10 blur-3xl" />

            <header className="absolute inset-x-0 top-0 z-10 border-b border-border/60 bg-background/80 backdrop-blur">
                <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
                    <Link
                        href="/"
                        aria-label="صفحه اصلی NOVA"
                        className="flex items-center gap-2.5"
                    >
                        <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <ShoppingBag className="size-5" />
                        </span>

                        <span className="text-2xl font-black tracking-tight">NOVA</span>
                    </Link>

                    <Link
                        href="/"
                        className="text-sm text-muted-foreground transition hover:text-primary"
                    >
                        بازگشت به فروشگاه
                    </Link>
                </div>
            </header>

            <div className="relative z-10 mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-black/5 lg:grid-cols-2">
                <section className="min-w-0 px-5 py-8 sm:px-10 sm:py-10 lg:px-12">
                    {children}
                </section>

                <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#1c2735] p-10 text-white lg:flex xl:p-12">
                    <div className="absolute -right-24 -top-20 size-80 rounded-full border-[40px] border-white/[0.03]" />
                    <div className="absolute -bottom-32 -left-24 size-96 rounded-full border-[50px] border-white/[0.03]" />
                    <div className="absolute right-1/2 top-1/2 size-64 -translate-y-1/2 translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />

                    <div className="relative z-10 flex items-center gap-3">
                        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                            <ShoppingBag className="size-6" />
                        </span>

                        <div>
                            <p className="text-2xl font-black tracking-tight">NOVA</p>
                            <p className="mt-1 text-xs text-slate-400">
                                تجربه‌ای بهتر از خرید آنلاین
                            </p>
                        </div>
                    </div>

                    <div className="relative z-10 py-12">
                        <div className="relative mx-auto flex aspect-square max-w-[260px] items-center justify-center">
                            <div className="absolute inset-0 rounded-full border border-white/10" />
                            <div className="absolute inset-8 rounded-full border border-white/10" />
                            <div className="absolute inset-16 rounded-full border border-white/10" />

                            <div className="relative flex size-36 items-center justify-center rounded-[2rem] bg-gradient-to-br from-primary to-rose-700 shadow-2xl shadow-primary/30">
                                <PackageCheck
                                    className="size-16 text-white"
                                    strokeWidth={1.3}
                                />

                                <span className="absolute -left-4 -top-4 flex size-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-lg">
                                    <CheckCircle2 className="size-6" />
                                </span>

                                <span className="absolute -bottom-3 -right-3 flex size-12 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg">
                                    <ShieldCheck className="size-6" />
                                </span>
                            </div>
                        </div>

                        <h2 className="mt-10 text-center text-3xl font-black leading-relaxed">
                            خرید هوشمندانه،
                            <br />
                            تجربه‌ای متفاوت
                        </h2>

                        <p className="mx-auto mt-4 max-w-sm text-center text-sm leading-8 text-slate-400">
                            محصولات مورد علاقه‌ات را پیدا کن، قیمت‌ها را مقایسه کن و خریدت را
                            راحت‌تر انجام بده.
                        </p>

                        <ul className="mx-auto mt-6 max-w-sm space-y-3">
                            {benefits.map((benefit) => (
                                <li
                                    key={benefit}
                                    className="flex items-center gap-2 text-sm text-slate-300"
                                >
                                    <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                                    {benefit}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-400">
                        <span>انتخابی برای سبک زندگی تو</span>
                        <span dir="ltr">NOVA © 2026</span>
                    </div>
                </aside>
            </div>
        </main>
    );
}