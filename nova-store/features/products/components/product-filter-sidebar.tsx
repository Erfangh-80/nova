"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Filter, SlidersHorizontal, X } from "lucide-react";

import type { ApiSchemas } from "@/lib/api/types";
import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import {
    buildProductListHref,
    compareProductPrices,
    getActiveProductFilterCount,
    normalizePriceInput,
    parseProductPrice,
} from "@/features/products/utils/product-list-query";

type Category = ApiSchemas["Category"];

type Props = {
    categories: Category[];
    filters: ProductListFilters;
    categoryError?: boolean;
};

function orderedCategories(categories: Category[]): Category[] {
    const roots = categories.filter((category) => !category.parentId);
    const ordered = roots.flatMap((root) => [
        root,
        ...categories.filter((category) => category.parentId === root.id),
    ]);
    const included = new Set(ordered.map((category) => category.id));

    return [
        ...ordered,
        ...categories.filter((category) => !included.has(category.id)),
    ];
}

function toPersianDigits(value: string): string {
    return value.replace(/[0-9]/g, (digit) =>
        String.fromCharCode(digit.charCodeAt(0) + 1728),
    );
}

function PriceRangeFilter({
    filters,
    idPrefix,
    onNavigate,
}: {
    filters: ProductListFilters;
    idPrefix: "desktop" | "mobile";
    onNavigate?: () => void;
}) {
    const router = useRouter();
    const [minValue, setMinValue] = useState(filters.minPrice ?? "");
    const [maxValue, setMaxValue] = useState(filters.maxPrice ?? "");
    const [error, setError] = useState<string | null>(null);

    function applyRange(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const min = normalizePriceInput(minValue);
        const max = normalizePriceInput(maxValue);
        const parsedMin = min ? parseProductPrice(min) : undefined;
        const parsedMax = max ? parseProductPrice(max) : undefined;

        if ((min && !parsedMin) || (max && !parsedMax)) {
            setError("قیمت را با حداکثر دو رقم اعشار وارد کنید.");
            return;
        }
        if (parsedMin && parsedMax && compareProductPrices(parsedMin, parsedMax) > 0) {
            setError("حداقل قیمت نباید از حداکثر قیمت بیشتر باشد.");
            return;
        }

        setError(null);
        router.push(buildProductListHref(filters, {
            minPrice: parsedMin ?? null,
            maxPrice: parsedMax ?? null,
            page: 1,
        }));
        onNavigate?.();
    }

    function clearRange() {
        setMinValue("");
        setMaxValue("");
        setError(null);
        router.push(buildProductListHref(filters, {
            minPrice: null,
            maxPrice: null,
            page: 1,
        }));
        onNavigate?.();
    }

    return (
        <section aria-labelledby={`price-filter-title-${idPrefix}`}>
            <div className="mb-3 flex items-center justify-between gap-2">
                <h3 id={`price-filter-title-${idPrefix}`} className="text-sm font-bold">محدودهٔ قیمت</h3>
                <span className="text-[11px] text-muted-foreground">تومان</span>
            </div>
            <form onSubmit={applyRange} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                    <label className="min-w-0 space-y-1">
                        <span className="text-xs text-muted-foreground">حداقل</span>
                        <input
                            type="text"
                            inputMode="decimal"
                            maxLength={18}
                            value={toPersianDigits(minValue)}
                            onChange={(event) => setMinValue(normalizePriceInput(event.currentTarget.value))}
                            aria-label="حداقل قیمت به تومان"
                            aria-invalid={Boolean(error)}
                            placeholder="بدون حداقل"
                            className="h-10 w-full min-w-0 rounded-xl border border-input bg-background px-2 text-sm tabular-nums outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                        />
                    </label>
                    <label className="min-w-0 space-y-1">
                        <span className="text-xs text-muted-foreground">حداکثر</span>
                        <input
                            type="text"
                            inputMode="decimal"
                            maxLength={18}
                            value={toPersianDigits(maxValue)}
                            onChange={(event) => setMaxValue(normalizePriceInput(event.currentTarget.value))}
                            aria-label="حداکثر قیمت به تومان"
                            aria-invalid={Boolean(error)}
                            placeholder="بدون حداکثر"
                            className="h-10 w-full min-w-0 rounded-xl border border-input bg-background px-2 text-sm tabular-nums outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                        />
                    </label>
                </div>
                {error ? <p role="alert" className="text-xs leading-5 text-destructive">{error}</p> : null}
                <div className="flex gap-2">
                    <button type="submit" className="min-h-9 flex-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90">
                        اعمال قیمت
                    </button>
                    {filters.minPrice !== undefined || filters.maxPrice !== undefined ? (
                        <button type="button" onClick={clearRange} className="min-h-9 rounded-xl border border-border px-3 text-xs font-semibold text-muted-foreground transition hover:text-primary">
                            پاک‌کردن
                        </button>
                    ) : null}
                </div>
            </form>
        </section>
    );
}

function CategoryFilterContent({
    categories,
    filters,
    categoryError,
    onNavigate,
    idPrefix,
}: Props & { onNavigate?: () => void; idPrefix: "desktop" | "mobile" }) {
    const categoryList = orderedCategories(categories);
    const selectedCount = filters.categoryIds.length;
    const clearHref = buildProductListHref(filters, {
        search: null,
        categoryIds: null,
        minPrice: null,
        maxPrice: null,
        sort: "newest",
        page: 1,
    });

    return (
        <div className="space-y-5">
            <section aria-labelledby={`category-filter-title-${idPrefix}`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 id={`category-filter-title-${idPrefix}`} className="text-sm font-bold">دسته‌بندی</h3>
                    {selectedCount > 0 ? (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            {selectedCount.toLocaleString("fa-IR")} انتخاب‌شده
                        </span>
                    ) : null}
                </div>

                {categoryError ? (
                    <p role="status" className="rounded-xl bg-muted/60 px-3 py-4 text-xs leading-6 text-muted-foreground">
                        دریافت دسته‌بندی‌ها ممکن نیست.
                    </p>
                ) : categoryList.length === 0 ? (
                    <p className="rounded-xl bg-muted/60 px-3 py-4 text-xs leading-6 text-muted-foreground">
                        دسته‌بندی‌ای برای فیلتر موجود نیست.
                    </p>
                ) : (
                    <nav aria-label="فیلتر بر اساس دسته‌بندی" className="space-y-1">
                        <Link
                            href={buildProductListHref(filters, { categoryIds: null, page: 1 })}
                            onClick={onNavigate}
                            aria-current={selectedCount === 0 ? "true" : undefined}
                            className={`flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition ${selectedCount === 0 ? "bg-primary/10 font-semibold text-primary" : "text-foreground hover:bg-muted"}`}
                        >
                            <span>همهٔ دسته‌ها</span>
                            {selectedCount === 0 ? <Check aria-hidden="true" className="size-4" /> : null}
                        </Link>

                        {categoryList.map((category) => {
                            const selected = filters.categoryIds.includes(category.id);
                            const nextCategoryIds = selected
                                ? filters.categoryIds.filter((id) => id !== category.id)
                                : [...filters.categoryIds, category.id];
                            const isChild = Boolean(category.parentId);

                            return (
                                <Link
                                    key={category.id}
                                    href={buildProductListHref(filters, { categoryIds: nextCategoryIds, page: 1 })}
                                    onClick={onNavigate}
                                    aria-current={selected ? "true" : undefined}
                                    className={`flex min-h-10 items-center justify-between gap-2 rounded-xl py-2 text-sm transition ${isChild ? "pr-6 pl-3" : "px-3 font-semibold"} ${selected ? "bg-primary/10 font-semibold text-primary" : "text-foreground hover:bg-muted"}`}
                                >
                                    <span className="min-w-0 truncate">{category.name}</span>
                                    {selected ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
                                </Link>
                            );
                        })}
                    </nav>
                )}
            </section>

            <PriceRangeFilter key={`${filters.minPrice ?? ""}:${filters.maxPrice ?? ""}`} filters={filters} idPrefix={idPrefix} onNavigate={onNavigate} />

            {getActiveProductFilterCount(filters) > 0 ? (
                <Link
                    href={clearHref}
                    onClick={onNavigate}
                    className="flex min-h-10 w-full items-center justify-center rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:border-primary/40 hover:text-primary"
                >
                    پاک‌کردن همهٔ فیلترها
                </Link>
            ) : null}
        </div>
    );
}

export function ProductFilterSidebar({ categories, filters, categoryError }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const activeCount = getActiveProductFilterCount(filters);

    return (
        <>
            <button
                type="button"
                onClick={() => dialogRef.current?.showModal()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:text-primary lg:hidden"
                aria-haspopup="dialog"
                aria-controls="product-filter-dialog"
            >
                <Filter aria-hidden="true" className="size-4" />
                فیلتر محصولات
                {activeCount > 0 ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                        {activeCount.toLocaleString("fa-IR")}
                    </span>
                ) : null}
            </button>

            <aside className="sticky top-32 hidden max-h-[calc(100vh-9rem)] w-64 shrink-0 self-start overflow-y-auto rounded-2xl border border-border bg-card p-4 lg:block">
                <div className="mb-4 flex items-center gap-2 border-b border-border pb-4">
                    <SlidersHorizontal aria-hidden="true" className="size-4 text-primary" />
                    <h2 className="text-sm font-bold">فیلترها</h2>
                </div>
                <CategoryFilterContent categories={categories} filters={filters} categoryError={categoryError} idPrefix="desktop" />
            </aside>

            <dialog
                id="product-filter-dialog"
                ref={dialogRef}
                aria-label="فیلتر محصولات"
                onClick={(event) => {
                    if (event.target === event.currentTarget) dialogRef.current?.close();
                }}
                className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(22rem,88vw)] max-w-none border-0 bg-transparent p-0 text-foreground backdrop:bg-slate-950/45"
            >
                <div className="flex h-full flex-col bg-background">
                    <header className="flex items-center justify-between border-b border-border px-4 py-4">
                        <div className="flex items-center gap-2">
                            <SlidersHorizontal aria-hidden="true" className="size-4 text-primary" />
                            <h2 className="font-bold">فیلتر محصولات</h2>
                        </div>
                        <button
                            type="button"
                            onClick={() => dialogRef.current?.close()}
                            aria-label="بستن فیلترها"
                            className="flex size-9 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        >
                            <X aria-hidden="true" className="size-5" />
                        </button>
                    </header>
                    <div className="flex-1 overflow-y-auto p-4">
                        <CategoryFilterContent
                            categories={categories}
                            filters={filters}
                            categoryError={categoryError}
                            idPrefix="mobile"
                            onNavigate={() => dialogRef.current?.close()}
                        />
                    </div>
                </div>
            </dialog>
        </>
    );
}
