import Link from "next/link";
import { ArrowLeft, Shapes } from "lucide-react";

import { CategorySlider } from "@/features/home/components/category-slider";
import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];
const MIN_CATEGORIES_FOR_SLIDER = 5;

export function CategoryStrip({
    categories,
    hasError,
}: {
    categories: Category[];
    hasError: boolean;
}) {
    return (
        <section id="store-categories" aria-labelledby="store-categories-heading" className="scroll-mt-32 space-y-5">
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
            ) : categories.length >= MIN_CATEGORIES_FOR_SLIDER ? (
                <CategorySlider
                    itemCount={categories.length}
                    itemKey={categories.map((category) => category.id).join("|")}
                >
                    {categories.map((category, index) => (
                        <Link
                            key={category.id}
                            href={`/products?categoryId=${encodeURIComponent(category.id)}`}
                            data-category-index={index}
                            className="group flex min-h-36 w-[82%] shrink-0 snap-start flex-col justify-between border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-primary/[0.025] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:w-[45%] sm:p-5 lg:w-[30%] xl:w-1/4"
                        >
                            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                <span className="text-sm font-black">{category.name.slice(0, 1)}</span>
                            </span>
                            <span className="mt-4">
                                <span className="block line-clamp-2 text-sm font-bold leading-6">{category.name}</span>
                                <span className="mt-1 block line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">
                                    {category.description || "مشاهدهٔ محصولات این دسته"}
                                </span>
                            </span>
                            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                                مرور محصولات
                                <ArrowLeft aria-hidden="true" className="size-3.5 transition-transform group-hover:-translate-x-1" />
                            </span>
                        </Link>
                    ))}
                </CategorySlider>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                    {categories.map((category) => (
                        <Link
                            key={category.id}
                            href={`/products?categoryId=${encodeURIComponent(category.id)}`}
                            aria-label={`مشاهده محصولات دستهٔ ${category.name}`}
                            className="group flex min-h-32 flex-col rounded-2xl border border-border bg-card p-3 transition-colors hover:border-primary/40 sm:min-h-36 sm:p-4"
                        >
                            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                <Shapes aria-hidden="true" className="size-5" />
                            </div>
                            <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-6">{category.name}</h3>
                            <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-primary">
                                مرور محصولات
                                <ArrowLeft aria-hidden="true" className="size-3.5" />
                            </span>
                        </Link>
                    ))}
                </div>
            )}
        </section>
    );
}
