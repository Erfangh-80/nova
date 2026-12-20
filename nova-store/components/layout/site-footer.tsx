import Link from "next/link";
import { ArrowLeft, PackageSearch, ShoppingCart } from "lucide-react";

const footerGroups = [
    {
        title: "فروشگاه",
        links: [
            { label: "همهٔ محصولات", href: "/products" },
            { label: "جدیدترین محصولات", href: "/products?sort=newest" },
            { label: "مرتب‌سازی بر اساس قیمت", href: "/products?sort=price_asc" },
            { label: "جست‌وجوی محصولات", href: "/search" },
        ],
    },
    {
        title: "حساب کاربری",
        links: [
            { label: "ورود یا ثبت‌نام", href: "/login" },
            { label: "پیشخوان حساب", href: "/account" },
            { label: "سفارش‌های من", href: "/account/orders" },
            { label: "علاقه‌مندی‌ها", href: "/account/wishlist" },
        ],
    },
    {
        title: "دسترسی سریع",
        links: [
            { label: "صفحهٔ اصلی", href: "/" },
            { label: "سبد خرید", href: "/cart" },
            { label: "نشانی‌های من", href: "/account/addresses" },
            { label: "اطلاعات حساب", href: "/account/profile" },
        ],
    },
];

export function SiteFooter() {
    return (
        <footer className="mt-12 border-t border-slate-800 bg-slate-950 text-slate-300 sm:mt-16">
            <div className="mx-auto grid max-w-7xl gap-9 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_2fr] md:gap-12 md:py-12 lg:px-8">
                <div className="max-w-sm">
                    <Link href="/" aria-label="صفحهٔ اصلی NOVA" className="inline-flex items-center gap-3">
                        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                            <ShoppingCart aria-hidden="true" className="size-5" />
                        </span>
                        <span className="text-2xl font-black tracking-tight text-white">NOVA</span>
                    </Link>
                    <p className="mt-4 text-sm leading-7 text-slate-400">
                        محصولات فروشگاه را در دسته‌بندی‌ها مرور کنید و جزئیات هر محصول را ببینید.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <Link href="/products" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-primary/60 hover:text-white">
                            <PackageSearch aria-hidden="true" className="size-4 text-primary" />
                            مرور محصولات
                        </Link>
                        <Link href="/cart" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-primary/60 hover:text-white">
                            <ShoppingCart aria-hidden="true" className="size-4 text-primary" />
                            سبد خرید
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-x-8">
                    {footerGroups.map((group) => (
                        <div key={group.title}>
                            <h2 className="mb-4 text-sm font-bold text-white">{group.title}</h2>
                            <ul className="space-y-3">
                                {group.links.map((link) => (
                                    <li key={link.href}>
                                        <Link href={link.href} className="inline-flex min-h-8 items-center text-xs leading-6 text-slate-400 transition-colors hover:text-white sm:text-sm">
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>

            <div className="border-t border-slate-800">
                <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-center text-[11px] text-slate-500 sm:px-6 sm:text-xs md:flex-row md:items-center md:justify-between lg:px-8">
                    <p>© تمامی حقوق این وب‌سایت متعلق به فروشگاه NOVA است.</p>
                    <Link href="/account" className="inline-flex min-h-8 items-center justify-center gap-1 transition-colors hover:text-slate-300">
                        ورود به حساب کاربری
                        <ArrowLeft aria-hidden="true" className="size-3.5" />
                    </Link>
                </div>
            </div>
        </footer>
    );
}
