"use client";

import { useRef, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import { buildProductListHref } from "@/features/products/utils/product-list-query";

export function ProductSearchForm({ filters }: { filters: ProductListFilters }) {
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const [isPending, startTransition] = useTransition();

    function submitSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const search = inputRef.current?.value.trim() ?? "";
        const href = buildProductListHref(filters, {
            search: search || null,
            page: 1,
        });
        startTransition(() => router.push(href));
    }

    return (
        <form
            onSubmit={submitSearch}
            aria-busy={isPending}
            dir="rtl"
            className="w-full min-w-0 sm:w-64 sm:flex-none"
        >
            <label className="sr-only" htmlFor="product-search">جست‌وجوی محصولات</label>
            <div className="flex h-12 min-w-0 overflow-hidden rounded-xl border border-input bg-background transition-colors focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15">
                <input
                    ref={inputRef}
                    id="product-search"
                    name="search"
                    type="search"
                    maxLength={100}
                    defaultValue={filters.search}
                    placeholder="نام محصول را جست‌وجو کنید"
                    disabled={isPending}
                    className="h-full min-w-0 flex-1 bg-transparent px-4 text-right text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                    type="submit"
                    aria-label="جست‌وجو"
                    title="جست‌وجو"
                    disabled={isPending}
                    className="inline-flex size-12 shrink-0 items-center justify-center bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
                >
                    <Search aria-hidden="true" className="size-4" />
                </button>
            </div>
        </form>
    );
}
