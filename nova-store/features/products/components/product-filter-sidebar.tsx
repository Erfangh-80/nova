"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, SlidersHorizontal, X } from "lucide-react";

import type { ApiSchemas } from "@/lib/api/types";
import type { ProductListFilters, ProductPriceBounds } from "@/features/products/types/product-list-filters";
import {
    buildProductListHref,
    formatIntegerToman,
    getActiveProductFilterCount,
    normalizePriceInput,
    toIntegerToman,
} from "@/features/products/utils/product-list-query";

type Category = ApiSchemas["Category"];

type Props = {
    categories: Category[];
    filters: ProductListFilters;
    categoryError?: boolean;
    priceBounds?: ProductPriceBounds;
};

type PriceRangeState = {
    sourceMin: string | undefined;
    sourceMax: string | undefined;
    sourceBoundsMin: string | undefined;
    sourceBoundsMax: string | undefined;
    min: string | undefined;
    max: string | undefined;
    minValue: string;
    maxValue: string;
    minEntered: boolean;
    maxEntered: boolean;
};

function formatPriceInput(value: string): string {
    return formatIntegerToman(value);
}

function getPriceScale(
    priceBounds: ProductPriceBounds | undefined,
    filters: ProductListFilters,
    includeAppliedFilters = true,
) {
    const candidates = [
        priceBounds?.min ? toIntegerToman(priceBounds.min, "floor") : undefined,
        priceBounds?.max ? toIntegerToman(priceBounds.max, "ceil") : undefined,
        ...(includeAppliedFilters ? [
            filters.minPrice ? toIntegerToman(filters.minPrice) : undefined,
            filters.maxPrice ? toIntegerToman(filters.maxPrice) : undefined,
        ] : []),
    ].filter((value): value is string => value !== undefined && value !== "");

    if (candidates.length === 0) return { min: undefined, max: undefined };
    return {
        min: candidates.reduce((smallest, value) => BigInt(value) < BigInt(smallest) ? value : smallest),
        max: candidates.reduce((largest, value) => BigInt(value) > BigInt(largest) ? value : largest),
    };
}

function sliderPercent(value: string, min: string, max: string): string {
    const minimum = BigInt(min);
    const maximum = BigInt(max);
    const span = maximum - minimum;
    if (span <= BigInt(0)) return "0%";

    const raw = BigInt(value);
    const bounded = raw < minimum ? minimum : raw > maximum ? maximum : raw;
    const basisPoints = ((bounded - minimum) * BigInt(10000)) / span;
    const whole = basisPoints / BigInt(100);
    const fraction = (basisPoints % BigInt(100)).toString().padStart(2, "0").replace(/0+$/, "");
    return fraction ? `${whole}.${fraction}%` : `${whole}%`;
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
    const [priceState, setPriceState] = useState<PriceRangeState>(() => ({
        sourceMin: filters.minPrice,
        sourceMax: filters.maxPrice,
        sourceBoundsMin: priceBounds?.min,
        sourceBoundsMax: priceBounds?.max,
        ...getPriceScale(priceBounds, filters),
        minValue: filters.minPrice ? toIntegerToman(filters.minPrice) ?? "" : "",
        maxValue: filters.maxPrice ? toIntegerToman(filters.maxPrice) ?? "" : "",
        minEntered: false,
        maxEntered: false,
    }));
    const [expanded, setExpanded] = useState(true);
    const [error, setError] = useState<string | null>(null);

    if (
        priceState.sourceMin !== filters.minPrice
        || priceState.sourceMax !== filters.maxPrice
        || priceState.sourceBoundsMin !== priceBounds?.min
        || priceState.sourceBoundsMax !== priceBounds?.max
    ) {
        const nextFilterMin = filters.minPrice ? toIntegerToman(filters.minPrice) ?? "" : "";
        const nextFilterMax = filters.maxPrice ? toIntegerToman(filters.maxPrice) ?? "" : "";
        const nextScale = getPriceScale(priceBounds, filters);
        const boundsChanged = priceState.sourceBoundsMin !== priceBounds?.min || priceState.sourceBoundsMax !== priceBounds?.max;
        setPriceState((current) => {
            const minStillMatchesDraft = current.minEntered && current.minValue === nextFilterMin;
            const maxStillMatchesDraft = current.maxEntered && current.maxValue === nextFilterMax;
            const keepManualScale = !boundsChanged && minStillMatchesDraft && maxStillMatchesDraft;
            return {
                ...current,
                sourceMin: filters.minPrice,
                sourceMax: filters.maxPrice,
                sourceBoundsMin: priceBounds?.min,
                sourceBoundsMax: priceBounds?.max,
                min: keepManualScale ? current.min : nextScale.min,
                max: keepManualScale ? current.max : nextScale.max,
                minValue: minStillMatchesDraft ? current.minValue : nextFilterMin,
                maxValue: maxStillMatchesDraft ? current.maxValue : nextFilterMax,
                minEntered: minStillMatchesDraft,
                maxEntered: maxStillMatchesDraft,
            };
        });
    }
    const { minValue, maxValue, minEntered, maxEntered } = priceState;
    const domainMin = priceState.min;
    const domainMax = priceState.max;
    const activeMin = minValue || domainMin;
    const activeMax = maxValue || domainMax;
    const hasSliderScale = domainMin !== undefined && domainMax !== undefined && BigInt(domainMax) > BigInt(domainMin);
    const hasValidRange = Boolean(minEntered && maxEntered && minValue && maxValue && BigInt(minValue) <= BigInt(maxValue));
    const valuesWithinScale = Boolean(
        hasSliderScale
        && (!minValue || (BigInt(minValue) >= BigInt(domainMin!) && BigInt(minValue) <= BigInt(domainMax!)))
        && (!maxValue || (BigInt(maxValue) >= BigInt(domainMin!) && BigInt(maxValue) <= BigInt(domainMax!))),
    );
    const sliderEnabled = hasValidRange && valuesWithinScale;
    const minPercent = sliderEnabled && activeMin
        ? sliderPercent(activeMin, domainMin!, domainMax!)
        : "0%";
    const maxPercent = sliderEnabled && activeMax
        ? sliderPercent(activeMax, domainMin!, domainMax!)
        : "100%";
    const sliderMinValue = activeMin;
    const sliderMaxValue = activeMax;

    function updateMin(value: string) {
        const normalized = normalizePriceInput(value);
        if (!normalized) {
            const resetScale = maxValue ? undefined : getPriceScale(priceBounds, filters, false);
            setPriceState((current) => ({ ...current, minValue: "", minEntered: false, ...(resetScale ?? {}) }));
            setError(null);
            if (!maxValue && (filters.minPrice !== undefined || filters.maxPrice !== undefined)) {
                router.push(buildProductListHref(filters, { minPrice: null, maxPrice: null, page: 1 }));
            }
            return;
        }
        const next = toIntegerToman(normalized);
        if (next === undefined) {
            setError("قیمت باید عددی حداکثر ۱۲ رقم باشد؛ اعشار به نزدیک‌ترین تومان گرد می‌شود.");
            return;
        }
        setPriceState((current) => ({
            ...current,
            min: current.min && BigInt(current.min) < BigInt(next) ? current.min : next,
            max: current.max && BigInt(current.max) > BigInt(next) ? current.max : next,
            minValue: next,
            minEntered: true,
            ...(maxValue && BigInt(next) > BigInt(maxValue) ? { maxValue: next } : {}),
        }));
        setError(null);
    }

    function updateMax(value: string) {
        const normalized = normalizePriceInput(value);
        if (!normalized) {
            const resetScale = minValue ? undefined : getPriceScale(priceBounds, filters, false);
            setPriceState((current) => ({ ...current, maxValue: "", maxEntered: false, ...(resetScale ?? {}) }));
            setError(null);
            if (!minValue && (filters.minPrice !== undefined || filters.maxPrice !== undefined)) {
                router.push(buildProductListHref(filters, { minPrice: null, maxPrice: null, page: 1 }));
            }
            return;
        }
        const next = toIntegerToman(normalized);
        if (next === undefined) {
            setError("قیمت باید عددی حداکثر ۱۲ رقم باشد؛ اعشار به نزدیک‌ترین تومان گرد می‌شود.");
            return;
        }
        setPriceState((current) => ({
            ...current,
            min: current.min && BigInt(current.min) < BigInt(next) ? current.min : next,
            max: current.max && BigInt(current.max) > BigInt(next) ? current.max : next,
            maxValue: next,
            maxEntered: true,
            ...(minValue && BigInt(next) < BigInt(minValue) ? { minValue: next } : {}),
        }));
        setError(null);
    }

    function applyRange(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const nextMin = minValue || undefined;
        const nextMax = maxValue || undefined;

        if (nextMin && nextMax && BigInt(nextMin) > BigInt(nextMax)) {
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
        const resetScale = getPriceScale(priceBounds, filters, false);
        setPriceState((current) => ({
            ...current,
            ...resetScale,
            minValue: "",
            maxValue: "",
            minEntered: false,
            maxEntered: false,
        }));
        setError(null);
        router.push(buildProductListHref(filters, {
            minPrice: null,
            maxPrice: null,
            page: 1,
        }));
        onNavigate?.();
    }

    function updateFromSlider(which: "min" | "max", value: string) {
        if (!/^\d+$/.test(value) || domainMin === undefined || domainMax === undefined) return;
        const requested = BigInt(value);
        if (which === "min") {
            const ceiling = maxValue ? BigInt(maxValue) : BigInt(domainMax);
            updateMin(requested > ceiling ? ceiling.toString() : value);
            return;
        }
        const floor = minValue ? BigInt(minValue) : BigInt(domainMin);
        updateMax(requested < floor ? floor.toString() : value);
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
                                    inputMode="numeric"
                                    maxLength={22}
                                    value={formatPriceInput(state)}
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
                            {hasSliderScale ? (
                                <div
                                    className={`nova-price-range relative h-7 px-2 ${sliderEnabled ? "" : "opacity-50"}`}
                                    role="group"
                                    aria-label="انتخاب محدوده قیمت با کشیدن دستگیره‌ها"
                                    aria-disabled={!sliderEnabled}
                                    dir="rtl"
                                >
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full"
                                        style={{
                                            background: sliderEnabled
                                                ? `linear-gradient(to left, var(--muted) 0%, var(--muted) ${minPercent}, var(--filter-range-active) ${minPercent}, var(--filter-range-active) ${maxPercent}, var(--muted) ${maxPercent}, var(--muted) 100%)`
                                                : "linear-gradient(to left, var(--muted), var(--muted))",
                                        }}
                                    />
                                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between px-0.5">
                                        {Array.from({ length: 7 }, (_, index) => (
                                            <span key={index} className="h-1.5 w-px rounded-full bg-muted-foreground/40" />
                                        ))}
                                    </div>
                                    <input
                                        aria-label="دستگیره حداقل قیمت"
                                        aria-valuetext={sliderMinValue === undefined ? undefined : `${formatPriceInput(sliderMinValue)} تومان`}
                                        type="range"
                                        min={domainMin}
                                        max={domainMax}
                                        step="1"
                                        value={sliderMinValue}
                                        disabled={!sliderEnabled}
                                        onChange={(event) => updateFromSlider("min", event.currentTarget.value)}
                                        className="absolute inset-0"
                                    />
                                    <input
                                        aria-label="دستگیره حداکثر قیمت"
                                        aria-valuetext={sliderMaxValue === undefined ? undefined : `${formatPriceInput(sliderMaxValue)} تومان`}
                                        type="range"
                                        min={domainMin}
                                        max={domainMax}
                                        step="1"
                                        value={sliderMaxValue}
                                        disabled={!sliderEnabled}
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
                            {hasValidRange && !valuesWithinScale ? (
                                <p role="status" className="px-1 text-[11px] leading-5 text-muted-foreground">
                                    بازهٔ واردشده بیرون از محدودهٔ کشویی است؛ برای این بازه از ورودی‌های دستی استفاده کنید.
                                </p>
                            ) : null}
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground" dir="rtl">
                                <span>ارزان‌ترین</span>
                                <span>گران‌ترین</span>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-1">
                            <button type="submit" className="min-h-9 flex-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90">
                                اعمال قیمت
                            </button>
                            {minValue || maxValue || filters.minPrice !== undefined || filters.maxPrice !== undefined ? (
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
    const categoryList = categories;
    const selectedCount = filters.categoryIds.length;
    const [categoriesExpanded, setCategoriesExpanded] = useState(true);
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
            <section className="border-t border-border pt-4" aria-labelledby={`category-filter-title-${idPrefix}`}>
                <button
                    type="button"
                    aria-expanded={categoriesExpanded}
                    aria-controls={`category-filter-panel-${idPrefix}`}
                    onClick={() => setCategoriesExpanded((current) => !current)}
                    className="flex min-h-9 w-full items-center justify-between gap-3 text-right"
                >
                    <span className="flex items-center gap-2.5">
                        <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
                        <span id={`category-filter-title-${idPrefix}`} className="text-sm font-bold">دسته‌بندی</span>
                        {selectedCount > 0 ? (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                {selectedCount.toLocaleString("fa-IR")}
                            </span>
                        ) : null}
                    </span>
                    <ChevronDown aria-hidden="true" className={`size-4 text-muted-foreground transition-transform ${categoriesExpanded ? "rotate-180" : ""}`} />
                </button>

                {categoriesExpanded ? (
                    <div id={`category-filter-panel-${idPrefix}`} className="mt-3">
                        {categoryError ? (
                            <p role="status" className="rounded-xl bg-muted/60 px-3 py-4 text-xs leading-6 text-muted-foreground">
                                دریافت دسته‌بندی‌ها ممکن نیست.
                            </p>
                        ) : categoryList.length === 0 ? (
                            <p className="rounded-xl bg-muted/60 px-3 py-4 text-xs leading-6 text-muted-foreground">
                                دسته‌بندی‌ای برای فیلتر موجود نیست.
                            </p>
                        ) : (
                            <>
                                <Link
                                    href={buildProductListHref(filters, { categoryIds: null, page: 1 })}
                                    onClick={onNavigate}
                                    aria-current={selectedCount === 0 ? "true" : undefined}
                                    className={`mb-2 flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition ${selectedCount === 0 ? "bg-primary/10 font-semibold text-primary" : "text-foreground hover:bg-muted"}`}
                                >
                                    <span>همهٔ دسته‌ها</span>
                                    {selectedCount === 0 ? <span aria-hidden="true" className="size-2 rounded-full bg-primary" /> : null}
                                </Link>
                                <div className="nova-category-scroll rounded-xl" tabIndex={0} aria-label="دسته‌بندی‌های قابل فیلتر">
                                    <nav aria-label="فیلتر بر اساس دسته‌بندی" className="space-y-1">
                                        {categoryList.map((category) => {
                                            const selected = filters.categoryIds.includes(category.id);
                                            const nextCategoryIds = selected
                                                ? filters.categoryIds.filter((id) => id !== category.id)
                                                : [...filters.categoryIds, category.id];

                                            return (
                                                <label
                                                    key={category.id}
                                                    className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${selected ? "bg-primary/10 font-semibold text-primary" : "text-foreground hover:bg-muted"}`}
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
                                </div>
                            </>
                        )}
                    </div>
                ) : null}
            </section>

            <PriceRangeFilter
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

            <aside className="sticky top-32 hidden w-64 shrink-0 self-start rounded-2xl border border-border bg-card p-4 lg:block">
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
                    <div className="min-h-0 flex-1 overflow-hidden p-4">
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
