import Link from "next/link";
import {
    BadgeCheck,
    MapPin,
    PackageCheck,
    Phone,
    Search,
    ShieldCheck,
    ShoppingCart,
    Smartphone,
    UserRound,
} from "lucide-react";

const benefits = [
    {
        title: "فروشگاه آنلاین NOVA",
        icon: BadgeCheck,
    },
    {
        title: "محصولات متنوع",
        icon: PackageCheck,
    },
    {
        title: "جستجوی آسان محصولات",
        icon: Search,
    },
    {
        title: "سبد خرید آنلاین",
        icon: ShoppingCart,
    },
    {
        title: "حساب کاربری امن",
        icon: UserRound,
    },
];

const footerGroups = [
    {
        title: "خرید از NOVA",
        links: [
            { label: "همه محصولات", href: "/products" },
            { label: "جدیدترین محصولات", href: "/products?sort=newest" },
            { label: "ارزان‌ترین محصولات", href: "/products?sort=price_asc" },
            { label: "جستجوی محصولات", href: "/search" },
            { label: "سبد خرید", href: "/cart" },
        ],
    },
    {
        title: "حساب کاربری",
        links: [
            { label: "ورود / ثبت‌نام", href: "/login" },
            { label: "حساب کاربری", href: "/account" },
            { label: "سفارش‌های من", href: "/account/orders" },
            { label: "علاقه‌مندی‌ها", href: "/account/wishlist" },
            { label: "آدرس‌های من", href: "/account/addresses" },
        ],
    },
    {
        title: "NOVA",
        links: [
            { label: "صفحه اصلی", href: "/" },
            { label: "پروفایل", href: "/account/profile" },
            { label: "امنیت حساب", href: "/account/profile/security" },
            { label: "ثبت‌نام", href: "/register" },
        ],
    },
];

export function SiteFooter() {
    return (
        <footer className="mt-12 border-t border-slate-700 bg-[#1c2735] text-slate-300 sm:mt-16">
            {/* Benefits */}
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 border-b border-slate-700 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:grid-cols-5 lg:px-8">
                {benefits.map(({ title, icon: Icon }) => (
                    <div
                        key={title}
                        className="flex flex-col items-center gap-3 text-center"
                    >
                        <div className="flex size-12 items-center justify-center rounded-xl border border-slate-600 text-slate-200 sm:size-14">
                            <Icon className="size-6 sm:size-7" strokeWidth={1.5} />
                        </div>
                        <p className="text-xs font-medium leading-6 sm:text-sm">{title}</p>
                    </div>
                ))}
            </div>

            {/* Contact bar */}
            <div className="mx-auto flex max-w-7xl flex-col gap-5 border-b border-slate-700 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
                <Link
                    href="/"
                    className="flex items-center gap-3"
                    aria-label="صفحه اصلی NOVA"
                >
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <PackageCheck className="size-6" />
                    </span>
                    <span className="text-2xl font-black tracking-tight text-white">
                        NOVA
                    </span>
                </Link>

                <Link
                    href="/account"
                    className="flex items-center gap-3 text-sm transition hover:text-white"
                >
                    <span className="flex size-10 items-center justify-center rounded-full bg-slate-700/60">
                        <Phone className="size-5" />
                    </span>
                    <span>
                        <span className="block text-xs text-slate-400">پشتیبانی و مشاوره</span>
                        <span className="mt-1 block font-bold text-white">
                            از طریق حساب کاربری
                        </span>
                    </span>
                </Link>

                <Link
                    href="/products"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 px-4 py-3 text-sm transition hover:border-slate-400 hover:bg-slate-700/50"
                >
                    <Smartphone className="size-5" />
                    مشاهده محصولات
                </Link>
            </div>

            {/* Links and catalog link */}
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-8 sm:px-6 md:grid-cols-4 lg:px-8">
                {footerGroups.map((group) => (
                    <div key={group.title}>
                        <h3 className="mb-5 text-sm font-bold text-white">
                            {group.title}
                        </h3>

                        <ul className="space-y-4">
                            {group.links.map((link) => (
                                <li key={link.label}>
                                    <Link
                                        href={link.href}
                                        className="text-xs leading-6 text-slate-400 transition hover:text-white sm:text-sm"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}

                {/* Catalog link */}
                <div className="col-span-2 md:col-span-1">
                    <h3 className="text-sm font-bold text-white">
                        محصولات جدید را ببین!
                    </h3>

                    <p className="mt-3 text-xs leading-6 text-slate-400">
                        جدیدترین محصولات فروشگاه NOVA را در کاتالوگ ببین.
                    </p>

                    <Link
                        href="/products?sort=newest"
                        className="mt-4 flex h-10 w-full items-center justify-center rounded-lg border border-slate-600 px-3 text-xs font-bold text-slate-200 transition hover:border-slate-400 hover:bg-slate-700/50"
                    >
                        مشاهده جدیدترین‌ها
                    </Link>
                </div>
            </div>

            {/* About */}
            <div className="border-y border-slate-700">
                <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-7 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
                    <div className="flex-1">
                        <h3 className="text-sm font-bold text-white">
                            درباره فروشگاه NOVA
                        </h3>

                        <p className="mt-3 text-xs leading-7 text-slate-400">
                            فروشگاه NOVA با هدف فراهم کردن تجربه‌ای ساده و مطمئن برای خرید
                            آنلاین راه‌اندازی شده است. در NOVA می‌توانی محصولات متنوع را
                            بررسی کنی، قیمت‌ها را مقایسه کنی و با اطلاعات کامل‌تر خریدت را
                            انجام دهی. هدف ما ارائه تجربه‌ای راحت، شفاف و قابل اعتماد برای
                            مشتریان است.
                        </p>
                    </div>

                    <div className="flex shrink-0 gap-3">
                        <Link
                            href="/account/profile/security"
                            aria-label="امنیت حساب"
                            className="flex size-20 items-center justify-center rounded-xl border border-slate-600 bg-white p-2 text-center text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                        >
                            <ShieldCheck className="size-10 text-emerald-600" />
                        </Link>

                        <Link
                            href="/products"
                            aria-label="همه محصولات"
                            className="flex size-20 items-center justify-center rounded-xl border border-slate-600 bg-white p-2 text-center text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                        >
                            <BadgeCheck className="size-10 text-slate-600" />
                        </Link>

                        <Link
                            href="/account/addresses"
                            aria-label="آدرس‌های من"
                            className="flex size-20 items-center justify-center rounded-xl border border-slate-600 bg-white p-2 text-center text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                        >
                            <MapPin className="size-10 text-rose-600" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Copyright */}
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-center text-[10px] text-slate-500 sm:px-6 sm:text-xs lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:text-right">
                <p>© تمامی حقوق این وب‌سایت متعلق به فروشگاه NOVA است.</p>
                <p>طراحی‌شده با دقت برای تجربه خرید بهتر</p>
            </div>
        </footer>
    );
}
