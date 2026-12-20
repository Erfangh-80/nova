import Link from "next/link";
import { ChevronLeft, ShieldCheck, ShoppingBag } from "lucide-react";

import { CartItem } from "./cart-item";
import { CartSummary } from "./cart-summary";

const mockItems = [
    {
        image: "/images/phone-nova-pro_1788692977.webp",
        name: "گوشی هوشمند Nova Pro",
        variant: "۲۵۶ گیگابایت · مشکی",
        price: "۴۲,۵۰۰,۰۰۰",
        originalPrice: "۴۵,۹۰۰,۰۰۰",
        discount: 7,
        quantity: 1,
    },
    {
        image: "/images/headphones_1754835753.webp",
        name: "هدفون بی‌سیم Nova",
        variant: "مشکی",
        price: "۲,۸۵۰,۰۰۰",
        originalPrice: "۳,۲۰۰,۰۰۰",
        discount: 11,
        quantity: 2,
    },
];

export function CartView() {
    return (
        <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
            <nav
                aria-label="مسیر صفحه"
                className="mb-8 flex items-center gap-2 text-sm text-muted-foreground"
            >
                <Link href="/" className="transition hover:text-foreground">
                    فروشگاه
                </Link>

                <ChevronLeft className="size-4" />

                <span className="font-medium text-foreground">سبد خرید</span>
            </nav>

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        سبد خرید
                    </h1>

                    <p className="mt-2 text-sm text-muted-foreground">
                        محصولات انتخاب‌شده‌ات رو بررسی کن.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm">
                    <ShoppingBag className="size-4" />
                    <span>۲ محصول</span>
                </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-8">
                <section className="rounded-2xl border border-border bg-card px-4 sm:px-6">
                    <div className="flex items-center justify-between border-b border-border py-5">
                        <h2 className="font-semibold">محصولات انتخاب‌شده</h2>

                        <button
                            type="button"
                            className="text-sm text-muted-foreground transition hover:text-destructive"
                        >
                            حذف همه
                        </button>
                    </div>

                    {mockItems.map((item) => (
                        <CartItem key={item.name} {...item} />
                    ))}

                    <div className="flex items-center gap-2 border-t border-border py-4 text-xs leading-6 text-muted-foreground">
                        <ShieldCheck className="size-4 shrink-0 text-emerald-600" />
                        <span>خرید امن و تضمین اصالت کالا در فروشگاه NOVA</span>
                    </div>
                </section>

                <div className="lg:sticky lg:top-6">
                    <CartSummary />
                </div>
            </div>
        </div>
    );
}