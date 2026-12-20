import Link from "next/link";
import {
    ArrowLeft,
    Backpack,
    BookOpen,
    Cable,
    CookingPot,
    Home,
    Laptop,
    Lightbulb,
    Shapes,
    Smartphone,
    type LucideIcon,
} from "lucide-react";

import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];

const categoryIcons: Record<string, LucideIcon> = {
    "کالای دیجیتال": Shapes,
    "موبایل و تبلت": Smartphone,
    "لپ‌تاپ و کامپیوتر": Laptop,
    "لوازم جانبی دیجیتال": Cable,
    "خانه و آشپزخانه": Home,
    "لوازم آشپزخانه": CookingPot,
    "خانهٔ هوشمند": Lightbulb,
    "سبک زندگی": Shapes,
    "کیف، سفر و ورزش": Backpack,
    "کتاب و نوشت‌افزار": BookOpen,
};

export function CategoryStrip({
    categories,
    hasError,
}: {
    categories: Category[];
    hasError: boolean;
}) {
    return (
        <section aria-labelledby="store-categories-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="mb-1 text-xs font-semibold text-primary">دسته‌بندی‌ها</p>
                    <h2 id="store-categories-heading" className="text-xl font-black sm:text-2xl">
                        دسته‌بندی‌های فروشگاه
                    </h2>
                </div>
                <span className="text-xs text-muted-foreground sm:text-sm">
                    از دستهٔ موردنظرتان شروع کنید
                </span>
            </div>

            {hasError ? (
                <p role="status" className="rounded-2xl border border-border bg-card px-4 py-5 text-sm text-muted-foreground">
                    دریافت دسته‌بندی‌ها در حال حاضر ممکن نیست.
                </p>
            ) : categories.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                    هنوز دسته‌بندی‌ای برای نمایش وجود ندارد.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
                    {categories.map((category) => {
                        const Icon = categoryIcons[category.name] ?? Shapes;

                        return (
                            <Link
                                key={category.id}
                                href={`/products?categoryId=${encodeURIComponent(category.id)}`}
                                aria-label={`مشاهده محصولات دستهٔ ${category.name}`}
                                className="group flex min-h-36 flex-col rounded-2xl border border-border bg-card p-3 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:min-h-40 sm:p-4"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:size-12">
                                        <Icon aria-hidden="true" className="size-5 sm:size-6" strokeWidth={1.8} />
                                    </span>
                                    <ArrowLeft aria-hidden="true" className="mt-1 size-4 text-muted-foreground/60 transition duration-200 group-hover:-translate-x-1 group-hover:text-primary" />
                                </div>

                                <div className="mt-3">
                                    <h3 className="line-clamp-2 text-sm font-bold leading-6 text-foreground sm:text-[15px]">
                                        {category.name}
                                    </h3>
                                    <p className="mt-1 line-clamp-2 min-h-10 text-[11px] leading-5 text-muted-foreground sm:text-xs">
                                        {category.description || "مشاهدهٔ محصولات این دسته"}
                                    </p>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
