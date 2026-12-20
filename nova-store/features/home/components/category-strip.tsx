import Link from "next/link";
import {
    Glasses,
    Heart,
    Shirt,
    ShoppingBag,
    Sparkles,
    Tag,
    Watch,
    type LucideIcon,
} from "lucide-react";

import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];

const iconByName: Array<[string[], LucideIcon]> = [
    [["عینک", "glasses"], Glasses],
    [["عطر", "perfume"], Sparkles],
    [["کیف", "bag"], ShoppingBag],
    [["ساعت", "watch"], Watch],
    [["عروسک", "toy"], Heart],
    [["پوشاک", "لباس", "clothing"], Shirt],
];

const styles = [
    ["bg-stone-100", "text-stone-800"],
    ["bg-amber-50", "text-amber-800"],
    ["bg-orange-50", "text-orange-800"],
    ["bg-slate-100", "text-slate-800"],
    ["bg-rose-100", "text-rose-700"],
    ["bg-violet-100", "text-violet-800"],
];

function getCategoryIcon(name: string): LucideIcon {
    const normalized = name.trim().toLocaleLowerCase();
    return iconByName.find(([terms]) =>
        terms.some((term) => normalized.includes(term.toLocaleLowerCase())),
    )?.[1] ?? Tag;
}

export function CategoryStrip({
    categories,
    hasError,
}: {
    categories: Category[];
    hasError: boolean;
}) {
    return (
        <section aria-label="دسته‌بندی‌های فروشگاه">
            {hasError ? (
                <p role="status" className="rounded-xl border border-border bg-card px-4 py-5 text-sm text-muted-foreground">
                    دریافت دسته‌بندی‌ها در حال حاضر ممکن نیست.
                </p>
            ) : categories.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
                    هنوز دسته‌بندی‌ای برای نمایش وجود ندارد.
                </p>
            ) : (
                <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4">
                    {categories.map((category, index) => {
                        const Icon = getCategoryIcon(category.name);
                        const [background, color] = styles[index % styles.length]!;

                        return (
                            <Link
                                key={category.id}
                                href={`/products?categoryId=${encodeURIComponent(category.id)}`}
                                className={`group relative flex h-28 min-w-[108px] snap-start flex-col items-center justify-between overflow-hidden rounded-xl border border-border ${background} pt-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md sm:h-32 sm:min-w-0 sm:flex-1`}
                            >
                                <div className="flex flex-1 items-center justify-center">
                                    <Icon
                                        aria-hidden="true"
                                        className={`size-12 ${color} transition-transform duration-200 group-hover:scale-110 sm:size-14`}
                                        strokeWidth={1.5}
                                    />
                                </div>
                                <div className="w-full bg-gradient-to-t from-black/70 to-black/0 px-2 pb-2 pt-5 text-center">
                                    <span className="text-xs font-bold text-white sm:text-sm">
                                        {category.name}
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
