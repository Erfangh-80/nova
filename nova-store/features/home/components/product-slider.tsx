"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ProductImageFallback } from "@/features/products/components/product-image-fallback";
import { formatPrice } from "@/features/products/utils/format-price";
import type { ProductSort } from "@/features/products/types/product-list-filters";
import type { ApiSchemas } from "@/lib/api/types";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];

const sortLinks: Array<[ProductSort, string]> = [
    ["newest", "جدیدترین"],
    ["price_asc", "ارزان‌ترین"],
    ["price_desc", "گران‌ترین"],
];

const sortHeadings: Record<ProductSort, string> = {
    newest: "جدیدترین محصولات",
    price_asc: "محصولات ارزان‌تر",
    price_desc: "محصولات گران‌تر",
};

export function ProductSlider({
    products,
    hasError,
    categories,
    sort,
}: {
    products: Product[];
    hasError: boolean;
    categories: Category[];
    sort: ProductSort;
}) {
    const sliderRef = useRef<HTMLDivElement>(null);
    const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

    const scroll = (direction: "next" | "prev") => {
        const slider = sliderRef.current;
        if (!slider) return;

        const card = slider.querySelector<HTMLElement>("[data-product-card]");
        const distance = card ? card.offsetWidth : 260;
        slider.scrollBy({
            left: direction === "next" ? distance : -distance,
            behavior: "smooth",
        });
    };

    return (
        <section aria-labelledby="latest-products-heading" className="w-full">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="mb-1 text-xs font-semibold text-primary sm:text-sm">
                        از فروشگاه NOVA
                    </p>
                    <h2 id="latest-products-heading" className="text-lg font-black sm:text-2xl">
                        {sortHeadings[sort]}
                    </h2>
                </div>

                <Link
                    href={`/products?sort=${sort}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline sm:text-sm"
                >
                    مشاهده همه
                    <ArrowLeft className="size-4" />
                </Link>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-3 py-3 sm:px-5">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <SlidersHorizontal className="size-4" />
                        <span>مرتب‌سازی محصولات:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {sortLinks.map(([sortOption, label]) => (
                            <Link
                                key={sortOption}
                                href={`/?homeSort=${sortOption}`}
                                aria-current={sortOption === sort ? "page" : undefined}
                                className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition sm:text-xs ${
                                    sortOption === sort
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-border bg-background text-muted-foreground hover:border-primary hover:text-primary"
                                }`}
                            >
                                {label}
                            </Link>
                        ))}
                    </div>
                </div>

                {hasError ? (
                    <p role="status" className="px-5 py-12 text-center text-sm text-muted-foreground">
                        دریافت محصولات در حال حاضر ممکن نیست.
                    </p>
                ) : products.length === 0 ? (
                    <p className="px-5 py-12 text-center text-sm text-muted-foreground">
                        محصولی برای نمایش وجود ندارد.
                    </p>
                ) : (
                    <div className="relative">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => scroll("prev")}
                            aria-label="محصولات قبلی"
                            className="absolute right-2 top-1/2 z-20 size-9 -translate-y-1/2 rounded-xl bg-background/95 shadow-md"
                        >
                            <ArrowRight className="size-4" />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => scroll("next")}
                            aria-label="محصولات بعدی"
                            className="absolute left-2 top-1/2 z-20 size-9 -translate-y-1/2 rounded-xl bg-background/95 shadow-md"
                        >
                            <ArrowLeft className="size-4" />
                        </Button>

                        <div
                            ref={sliderRef}
                            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                            {products.map((product) => (
                                <article
                                    key={product.id}
                                    data-product-card
                                    className="group relative flex w-[72%] shrink-0 snap-start flex-col border-l border-border bg-card p-3 transition-colors hover:bg-muted/20 sm:w-1/2 sm:p-4 lg:w-1/4"
                                >
                                    <div className="mb-2 flex min-h-6 items-center justify-between gap-2">
                                        {categoryNames.has(product.categoryId) ? (
                                            <span className="max-w-full truncate rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                                                {categoryNames.get(product.categoryId)}
                                            </span>
                                        ) : <span />}
                                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${product.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                                            {product.stock > 0 ? "موجود" : "ناموجود"}
                                        </span>
                                    </div>

                                    <Link
                                        href={`/products/${encodeURIComponent(product.id)}`}
                                        className="relative mb-3 block aspect-square overflow-hidden rounded-xl bg-muted/30"
                                        aria-label={`مشاهده ${product.name}`}
                                    >
                                        <ProductImageFallback className="size-full transition-transform duration-300 group-hover:scale-105" />
                                    </Link>

                                    <Link
                                        href={`/products/${encodeURIComponent(product.id)}`}
                                        className="line-clamp-2 min-h-10 text-xs font-semibold leading-6 hover:text-primary sm:text-sm"
                                    >
                                        {product.name}
                                    </Link>

                                    <div className="mt-3 flex items-end justify-between gap-2">
                                        <p className="text-sm font-black text-primary sm:text-base">
                                            {formatPrice(product.price)}
                                            <span className="mr-1 text-[10px] font-medium text-muted-foreground">
                                                تومان
                                            </span>
                                        </p>
                                    </div>

                                    <div className="mt-3 border-t border-border pt-3 text-[10px] text-muted-foreground">
                                        {product.stock > 0
                                            ? `موجودی: ${product.stock.toLocaleString("fa-IR")}`
                                            : "در حال حاضر موجود نیست"}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
