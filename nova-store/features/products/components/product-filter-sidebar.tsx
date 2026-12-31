"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, SlidersHorizontal, X } from "lucide-react";

import type { ApiSchemas } from "@/lib/api/types";
import type { ProductListFilters, ProductPriceBounds } from "@/features/products/types/product-list-filters";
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
    priceBounds?: ProductPriceBounds;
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

function formatPriceInput(value: string): string {
    const normalized = normalizePriceInput(value);
    if (!normalized) return "";
    const [whole, fraction] = normalized.split(".");
    const formattedWhole = Number(whole).toLocaleString("fa-IR");
    return fraction === undefined
        ? formattedWhole
        : `${formattedWhole}٫${toPersianDigits(fraction)}`;
}

function sliderPrice(value: number): string {
    return value.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
}

function PriceRangeFilter({
    filters,
    priceBounds,
    idPrefix,
    onNavigate,
}: {
    filters: ProductListFilters;
    priceBounds?: ProductPriceBounds;
    idPrefix: "desktop" | "mobile";
    onNavigate?: () => void;
}) {
    const router = useRouter();
    const [minValue, setMinValue] = useState(filters.minPrice ?? "");
    const [maxValue, setMaxValue] = useState(filters.maxPrice ?? "");
    const [editingField, setEditingField] = useState<"min" | "max" | null>(null);
    const [expanded, setExpanded] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const candidates = [priceBounds?.min, priceBounds?.max, filters.minPrice, filters.maxPrice, minValue, maxValue]
        .filter((value): value is string => Boolean(value && parseProductPrice(value)));
    const domainMin = candidates.length
        ? Math.min(...candidates.map(Number))
        : undefined;
    const domainMax = candidates.length
        ? Math.max(...candidates.map(Number))
        : undefined;
    const parsedMin = parseProductPrice(minValue);
    const parsedMax = parseProductPrice(maxValue);
    const activeMin = parsedMin ? Number(parsedMin) : domainMin;
    const activeMax = parsedMax ? Number(parsedMax) : domainMax;
    const hasSliderRange = domainMin !== undefined && domainMax !== undefined && domainMax > domainMin;
    const minPercent = hasSliderRange && activeMin !== undefined
        ? ((activeMin - domainMin) / (domainMax - domainMin)) * 100
        : 0;
    const maxPercent = hasSliderRange && activeMax !== undefined
        ? ((activeMax - domainMin) / (domainMax - domainMin)) * 100
        : 100;

    function updateMin(value: string) {
        const next = normalizePriceInput(value);
        setMinValue(next);
        setError(null);
        const nextMin = parseProductPrice(next);
        const currentMax = parseProductPrice(maxValue);
        if (nextMin && currentMax && compareProductPrices(nextMin, currentMax) > 0) {
            setMaxValue(nextMin);
        }
    }

    function updateMax(value: string) {
        const next = normalizePriceInput(value);
        setMaxValue(next);
        setError(null);
        const nextMax = parseProductPrice(next);
        const currentMin = parseProductPrice(minValue);
        if (nextMax && currentMin && compareProductPrices(nextMax, currentMin) < 0) {
            setMinValue(nextMax);
        }
    }

    function applyRange(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const min = normalizePriceInput(minValue);
        const max = normalizePriceInput(maxValue);
        const nextMin = min ? parseProductPrice(min) : undefined;
        const nextMax = max ? parseProductPrice(max) : undefined;

        if ((min && !nextMin) || (max && !nextMax)) {
            setError("قیمت را با حداکثر دو رقم اعشار وارد کنید.");
            return;
        }
        if (nextMin && nextMax && compareProductPrices(nextMin, nextMax) > 0) {
            setError("حداقل قیمت نباید از حداکثر قیمت بیشتر باشد.");
            return;
        }

        setError(null);
        router.push(buildProductListHref(filters, {
            minPrice: nextMin ?? null,
            maxPrice: nextMax ?? null,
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

    function updateFromSlider(which: "min" | "max", value: string) {
        const exact = sliderPrice(Number(value));
        if (which === "min") updateMin(exact);
        else updateMax(exact);
    }

    return (
        <section className="border-t border-border pt-4" aria-labelledby={`price-filter-title-${idPrefix}`}>
            <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`price-filter-panel-${idPrefix}`}
                onClick={() => setExpanded((current) => !current)}
                className="flex min-h-9 w-full items-center justify-between gap-3 text-right"
            >
                <span className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
                    <span id={`price-filter-title-${idPrefix}`} className="text-sm font-bold">محدوده قیمت</span>
                </span>
                <ChevronDown aria-hidden="true" className={`size-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
            </button>

            {expanded ? (
                <div id={`price-filter-panel-${idPrefix}`} className="mt-4 space-y-5">
                    <form onSubmit={applyRange} className="space-y-3">
                        {([
                            { key: "min", label: "از", state: minValue, update: updateMin, aria: "حداقل قیمت به تومان" },
                            { key: "max", label: "تا", state: maxValue, update: updateMax, aria: "حداکثر قیمت به تومان" },
                        ] as const).map(({ key, label, state, update, aria }) => (
                            <label key={key} className="flex min-h-12 items-center gap-2 border-b border-border px-1 focus-within:border-primary">
                                <span className="w-5 shrink-0 text-xs text-muted-foreground">{label}</span>
                                <input
                                    id={`product-price-${key}-${idPrefix}`}
                                    type="text"
                                    inputMode="decimal"
                                    maxLength={22}
                                    value={editingField === key ? toPersianDigits(state) : formatPriceInput(state)}
                                    onFocus={() => setEditingField(key)}
                                    onBlur={() => setEditingField(null)}
                                    onChange={(event) => update(event.currentTarget.value)}
                                    aria-label={aria}
                                    aria-invalid={Boolean(error)}
                                    placeholder={key === "min" ? "بدون حداقل" : "بدون حداکثر"}
                                    className="h-10 min-w-0 flex-1 border-0 bg-transparent text-right text-base font-bold tabular-nums text-foreground outline-none placeholder:text-xs placeholder:font-normal placeholder:text-muted-foreground"
                                />
                                <span className="shrink-0 text-[11px] text-muted-foreground">تومان</span>
                            </label>
                        ))}
                        {error ? <p role="alert" className="text-xs leading-5 text-destructive">{error}</p> : null}

                        <div className="space-y-2 pt-1">
                            {hasSliderRange ? (
                                <div
                                    className="nova-price-range relative h-7 px-2"
                                    role="group"
                                    aria-label="انتخاب محدوده قیمت با کشیدن دستگیره‌ها"
                                    dir="rtl"
                                >
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full"
                                        style={{
                                            background: `linear-gradient(to left, var(--muted) 0%, var(--muted) ${minPercent}%, var(--filter-range-active) ${minPercent}%, var(--filter-range-active) ${maxPercent}%, var(--muted) ${maxPercent}%, var(--muted) 100%)`,
                                        }}
                                    />
                                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between px-0.5">
                                        {Array.from({ length: 7 }, (_, index) => (
                                            <span key={index} className="h-1.5 w-px rounded-full bg-muted-foreground/40" />
                                        ))}
                                    </div>
                                    <input
                                        aria-label="دستگیره حداقل قیمت"
                                        aria-valuetext={activeMin === undefined ? undefined : `${formatPriceInput(String(activeMin))} تومان`}
                                        type="range"
                                        min={domainMin}
                                        max={activeMax ?? domainMax}
                                        step="0.01"
                                        value={activeMin ?? domainMin}
                                        disabled={!hasSliderRange}
                                        onChange={(event) => updateFromSlider("min", event.currentTarget.value)}
                                        className="absolute inset-0"
                                    />
                                    <input
                                        aria-label="دستگیره حداکثر قیمت"
                                        aria-valuetext={activeMax === undefined ? undefined : `${formatPriceInput(String(activeMax))} تومان`}
                                        type="range"
                                        min={activeMin ?? domainMin}
                                        max={domainMax}
                                        step="0.01"
                                        value={activeMax ?? domainMax}
                                        disabled={!hasSliderRange}
                                        onChange={(event) => updateFromSlider("max", event.currentTarget.value)}
                                        className="absolute inset-0"
                                    />
                                </div>
                            ) : (
                                <p className="px-1 text-[11px] leading-5 text-muted-foreground">
                                    {domainMin === undefined
                                        ? "برای انتخاب بازه، ابتدا محصولات قابل فیلتر را بارگذاری کنید."
                                        : "برای این نتایج بازهٔ قیمتی گسترده‌تری در دسترس نیست؛ قیمت را دستی وارد کنید."}
                                </p>
                            )}
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground" dir="rtl">
                                <span>ارزان‌ترین</span>
                                <span>گران‌ترین</span>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-1">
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
                </div>
            ) : null}
        </section>
    );
}

function CategoryFilterContent({
    categories,
    filters,
    categoryError,
    priceBounds,
    onNavigate,
    idPrefix,
}: Props & { onNavigate?: () => void; idPrefix: "desktop" | "mobile" }) {
    const router = useRouter();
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
                            {selectedCount === 0 ? <span aria-hidden="true" className="size-2 rounded-full bg-primary" /> : null}
                        </Link>

                        {categoryList.map((category) => {
                            const selected = filters.categoryIds.includes(category.id);
                            const nextCategoryIds = selected
                                ? filters.categoryIds.filter((id) => id !== category.id)
                                : [...filters.categoryIds, category.id];
                            const isChild = Boolean(category.parentId);

                            return (
                                <label
                                    key={category.id}
                                    className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl py-2 text-sm transition ${isChild ? "pr-6 pl-3" : "px-3 font-semibold"} ${selected ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"}`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selected}
                                        aria-label={`انتخاب دسته ${category.name}`}
                                        onChange={() => {
                                            router.push(buildProductListHref(filters, { categoryIds: nextCategoryIds, page: 1 }));
                                            onNavigate?.();
                                        }}
                                        className="size-4 shrink-0 cursor-pointer rounded border-2 border-border accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                    />
                                    <span className="min-w-0 flex-1 truncate">{category.name}</span>
                                </label>
                            );
                        })}
                    </nav>
                )}
            </section>

            <PriceRangeFilter
                key={`${filters.categoryIds.join("|")}:${filters.search ?? ""}:${filters.minPrice ?? ""}:${filters.maxPrice ?? ""}:${filters.sort}:${filters.page}`}
                filters={filters}
                priceBounds={priceBounds}
                idPrefix={idPrefix}
                onNavigate={onNavigate}
            />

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

export function ProductFilterSidebar({ categories, filters, categoryError, priceBounds }: Props) {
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
                <CategoryFilterContent categories={categories} filters={filters} priceBounds={priceBounds} categoryError={categoryError} idPrefix="desktop" />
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
                            priceBounds={priceBounds}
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
