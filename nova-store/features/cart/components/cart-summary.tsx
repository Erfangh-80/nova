import Link from "next/link";
import { ArrowLeft, TicketPercent, Truck } from "lucide-react";

export function CartSummary() {
    return (
        <aside className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-lg font-bold">خلاصه سفارش</h2>

            <div className="mt-6 space-y-5 text-sm">
                <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">قیمت کالاها</span>
                    <span>۴۹,۷۰۰,۰۰۰ تومان</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">تخفیف محصولات</span>
                    <span className="font-medium text-emerald-600">
                        ۴,۵۰۰,۰۰۰ تومان
                    </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">هزینه ارسال</span>
                    <span className="font-medium text-emerald-600">رایگان</span>
                </div>
            </div>

            <div className="my-6 border-t border-dashed border-border" />

            <div className="flex items-center gap-2 rounded-xl border border-border p-3">
                <TicketPercent className="size-5 shrink-0 text-muted-foreground" />

                <span className="flex-1 text-sm text-muted-foreground">
                    کد تخفیف دارید؟
                </span>

                <button
                    type="button"
                    className="text-sm font-medium text-primary"
                >
                    افزودن
                </button>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-xl bg-muted/60 p-3">
                <Truck className="size-5 shrink-0 text-muted-foreground" />

                <p className="text-xs leading-6 text-muted-foreground">
                    سفارش شما با بسته‌بندی ایمن ارسال خواهد شد.
                </p>
            </div>

            <div className="my-6 border-t border-border" />

            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="font-semibold">مبلغ قابل پرداخت</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        شامل تخفیف محصولات
                    </p>
                </div>

                <p className="text-left text-lg font-bold">
                    ۴۵,۲۰۰,۰۰۰
                    <span className="mr-1 text-xs font-normal text-muted-foreground">
                        تومان
                    </span>
                </p>
            </div>

            <Link
                href="/checkout"
                className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
                ادامه فرایند خرید
                <ArrowLeft className="size-4" />
            </Link>

            <p className="mt-4 text-center text-xs leading-6 text-muted-foreground">
                هزینه نهایی ارسال در مرحله بعد مشخص می‌شود.
            </p>
        </aside>
    );
}