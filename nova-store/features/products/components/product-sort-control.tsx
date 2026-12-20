"use client";

import { useRouter } from "next/navigation";

import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import {
    buildProductListHref,
    parseProductSort,
} from "@/features/products/utils/product-list-query";

export function ProductSortControl({ filters }: { filters: ProductListFilters }) {
    const router = useRouter();

    return (
        <div className="flex items-center gap-2">
            <label htmlFor="product-sort" className="whitespace-nowrap text-sm text-muted-foreground">
                مرتب‌سازی
            </label>
            <select
                id="product-sort"
                value={filters.sort}
                onChange={(event) => {
                    router.push(
                        buildProductListHref(filters, {
                            sort: parseProductSort(event.currentTarget.value),
                            page: 1,
                        }),
                    );
                }}
                className="h-11 min-w-36 rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15"
            >
                <option value="newest">جدیدترین</option>
                <option value="price_asc">ارزان‌ترین</option>
                <option value="price_desc">گران‌ترین</option>
            </select>
        </div>
    );
}
