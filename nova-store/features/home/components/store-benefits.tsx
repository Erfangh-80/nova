import Link from "next/link";
import { ArrowLeft, FolderTree, SearchCheck, UserRound } from "lucide-react";

const waysToShop = [
    {
        icon: FolderTree,
        title: "مرور دسته‌بندی‌ها",
        description: "ورود به محصولات از دسته‌های موجود در فروشگاه.",
        href: "#store-categories",
    },
    {
        icon: SearchCheck,
        title: "جست‌وجو و فیلتر",
        description: "پیدا کردن محصولات با جست‌وجو و مرتب‌سازی فهرست.",
        href: "/products",
    },
    {
        icon: UserRound,
        title: "مدیریت حساب",
        description: "دسترسی به حساب و سفارش‌ها از بخش کاربری.",
        href: "/account",
    },
];

export function StoreBenefits() {
    return (
        <section aria-labelledby="store-benefits-title" className="border-y border-border py-7 sm:py-9">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-xs font-bold text-primary">NOVA</p>
                    <h2 id="store-benefits-title" className="mt-1 text-lg font-black sm:text-xl">
                        ابزارهای خرید در دسترس شما
                    </h2>
                </div>
                <Link href="/products" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary sm:text-sm">
                    مرور کاتالوگ
                    <ArrowLeft aria-hidden="true" className="size-4" />
                </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
                {waysToShop.map(({ icon: Icon, title, description, href }) => (
                    <Link
                        key={title}
                        href={href}
                        className="group flex min-h-28 items-start gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/35 hover:bg-primary/[0.025] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                    >
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                            <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <span>
                            <span className="block text-sm font-bold">{title}</span>
                            <span className="mt-1 block text-xs leading-6 text-muted-foreground">{description}</span>
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
}
