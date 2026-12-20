import Link from "next/link";
import {
    ArrowLeft,
    Heart,
    Package,
    ShoppingBag,
    MapPin,
    ChevronLeft,
    CircleCheck,
    Clock3,
} from "lucide-react";

const stats = [
    {
        label: "سفارش‌های موفق",
        value: "۱۵",
        icon: Package,
        color:
            "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
    },
    {
        label: "سفارش‌های ناموفق",
        value: "۳",
        icon: Package,
        color: "bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-400",
    },
    {
        label: "سفارش‌های در انتظار",
        value: "۳",
        icon: Clock3,
        color:
            "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
    },
    {
        label: "سبد خرید",
        value: "۸",
        icon: ShoppingBag,
        color: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
    },
];

const orders = [
    {
        id: "ORD-2025-0481",
        date: "۱۴۰۵/۰۷/۲۵",
        amount: "۳,۲۰۰,۰۰۰",
        status: "پرداخت شده",
        paid: true,
    },
    {
        id: "ORD-2025-0392",
        date: "۱۴۰۵/۰۷/۱۸",
        amount: "۱,۶۱۵,۰۰۰",
        status: "در انتظار پرداخت",
        paid: false,
    },
];

export function AccountDashboard() {
    return (
        <div className="space-y-6">
            {/* Header */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            خوش برگشتی، محمد 👋
                        </p>
                        <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">
                            حساب کاربری شما
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                            وضعیت سفارش‌ها و محصولات موردعلاقه‌ات را اینجا دنبال کن.
                        </p>
                    </div>
                    <Link
                        href="/products"
                        className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600 sm:self-auto"
                    >
                        ادامه خرید <ArrowLeft size={16} />
                    </Link>
                </div>
            </section>

            {/* Stats */}
            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {stats.map(({ label, value, icon: Icon, color }) => (
                    <article
                        key={label}
                        className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-white/[0.07] dark:bg-[#171923]"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="text-xs leading-5 text-slate-500 sm:text-sm dark:text-slate-400">
                                    {label}
                                </p>
                                <p className="mt-3 text-2xl font-extrabold">{value}</p>
                            </div>
                            <span
                                className={`flex h-10 w-10 items-center justify-center rounded-full ${color}`}
                            >
                                <Icon size={19} />
                            </span>
                        </div>
                    </article>
                ))}
            </section>

            {/* Wishlist */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="mb-5 flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 font-extrabold">
                        <span className="h-2 w-2 rounded-full bg-rose-500" /> آخرین
                        علاقه‌مندی‌ها
                    </h3>
                    <Link
                        href="/account/wishlist"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500"
                    >
                        مشاهده همه <ChevronLeft size={15} />
                    </Link>
                </div>
                <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-white/10">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-rose-500 dark:bg-white/[0.04]">
                        <Heart size={27} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="font-bold leading-7">
                            گوشی موبایل سامسونگ مدل Galaxy A54
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-extrabold">۱۰,۲۰۰,۰۰۰ تومان</span>
                            <span className="text-xs text-slate-400 line-through">
                                ۱۲,۰۰۰,۰۰۰
                            </span>
                            <span className="rounded-full bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-500 dark:bg-rose-500/10">
                                ۱۵٪ تخفیف
                            </span>
                        </div>
                    </div>
                    <Link
                        href="/account/wishlist"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm hover:border-rose-200 hover:text-rose-500 dark:border-white/10"
                    >
                        جزئیات <ArrowLeft size={15} />
                    </Link>
                </div>
            </section>

            {/* Orders */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 dark:border-white/[0.07] dark:bg-[#171923]">
                <div className="mb-5 flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 font-extrabold">
                        <span className="h-2 w-2 rounded-full bg-rose-500" /> آخرین سفارش‌ها
                    </h3>
                    <Link
                        href="/account/orders"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500"
                    >
                        همه سفارش‌ها <ChevronLeft size={15} />
                    </Link>
                </div>
                <div className="space-y-3">
                    {orders.map((o) => (
                        <article
                            key={o.id}
                            className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-white/10"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold">
                                    کد سفارش:{" "}
                                    <span dir="ltr" className="inline-block">
                                        {o.id}
                                    </span>
                                </p>
                                <p className="mt-2 text-xs text-slate-400">تاریخ: {o.date}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${o.paid
                                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                                        : "bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-400"
                                        }`}
                                >
                                    {o.paid ? <CircleCheck size={14} /> : <Clock3 size={14} />}{" "}
                                    {o.status}
                                </span>
                                <span className="text-sm font-bold">{o.amount} تومان</span>
                                <Link
                                    href={`/account/orders/${o.id}`}
                                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-500"
                                >
                                    جزئیات <ChevronLeft size={15} />
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* Quick links */}
            <section className="grid gap-3 sm:grid-cols-3">
                <QuickLink
                    href="/account/orders"
                    icon={<Package size={19} />}
                    title="پیگیری سفارش"
                    text="وضعیت سفارش‌ها را بررسی کن"
                />
                <QuickLink
                    href="/account/addresses"
                    icon={<MapPin size={19} />}
                    title="آدرس‌های من"
                    text="آدرس ارسال را مدیریت کن"
                />
                <QuickLink
                    href="/account/wishlist"
                    icon={<Heart size={19} />}
                    title="علاقه‌مندی‌ها"
                    text="محصولات ذخیره‌شده را ببین"
                />
            </section>
        </div>
    );
}

function QuickLink({
    href,
    icon,
    title,
    text,
}: {
    href: string;
    icon: React.ReactNode;
    title: string;
    text: string;
}) {
    return (
        <Link
            href={href}
            className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-rose-200 dark:border-white/[0.07] dark:bg-[#171923]"
        >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
                {icon}
            </span>
            <span>
                <span className="block text-sm font-bold">{title}</span>
                <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                    {text}
                </span>
            </span>
            <ChevronLeft size={16} className="mr-auto text-slate-400" />
        </Link>
    );
}