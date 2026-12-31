"use client";

import { useRouter } from "next/navigation";

import type { ProductListFilters, ProductSort } from "@/features/products/types/product-list-filters";
import { buildProductListHref } from "@/features/products/utils/product-list-query";

const options: ReadonlyArray<{ value: ProductSort; label: string }> = [
    { value: "newest", label: "جدیدترین" },
    { value: "price_asc", label: "ارزان‌ترین" },
    { value: "price_desc", label: "گران‌ترین" },
];

export function ProductSortControl({ filters }: { filters: ProductListFilters }) {
    const router = useRouter();

    return (
        <div
            role="group"
            aria-label="مرتب‌سازی محصولات"
            dir="rtl"
            className="flex min-w-0 flex-wrap items-center gap-1 rounded-xl bg-muted/60 p-1"
        >
            {options.map(({ value, label }) => {
                const selected = filters.sort === value;
                return (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                            if (!selected) router.push(buildProductListHref(filters, { sort: value, page: 1 }));
                        }}
                        className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:px-3 ${selected ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:bg-card/70 hover:text-foreground"}`}
                    >
                        {label}
                    </button>
                );
            })}
        </div>
    );
}
