import Link from "next/link";
import { ShoppingBag } from "lucide-react";

export function EmptyCart() {
    return (
        <section className="flex min-h-105 flex-col items-center justify-center px-4 py-16 text-center">
            <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-muted">
                <ShoppingBag className="size-9 text-muted-foreground" />
            </div>

            <h2 className="text-xl font-bold">سبد خریدت خالیه!</h2>

            <p className="mt-3 max-w-sm text-sm leading-7 text-muted-foreground">
                هنوز محصولی به سبد خریدت اضافه نکردی. محصولات فروشگاه رو
                ببین و محصول موردنظرت رو انتخاب کن.
            </p>

            <Link
                href="/"
                className="mt-7 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
                بازگشت به فروشگاه
            </Link>
        </section>
    );
}