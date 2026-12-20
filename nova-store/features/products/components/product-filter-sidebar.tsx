"use client";

import { useRef } from "react";
import Link from "next/link";
import { Check, Filter, SlidersHorizontal, X } from "lucide-react";

import type { ApiSchemas } from "@/lib/api/types";
import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import { buildProductListHref } from "@/features/products/utils/product-list-query";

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

function CategoryFilterContent({
    categories,
    filters,
    categoryError,
    onNavigate,
    idPrefix,
}: Props & { onNavigate?: () => void; idPrefix: "desktop" | "mobile" }) {
    const selectedCount = Number(Boolean(filters.search)) + Number(Boolean(filters.categoryId));
    const categoryList = orderedCategories(categories);

    return (
        <div className="space-y-5">
            <section aria-labelledby={`category-filter-title-${idPrefix}`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 id={`category-filter-title-${idPrefix}`} className="text-sm font-bold">
                        دسته‌بندی
                    </h3>
                    {selectedCount > 0 ? (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            {selectedCount.toLocaleString("fa-IR")} فعال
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
                            href={buildProductListHref(filters, { categoryId: null, page: 1 })}
                            onClick={onNavigate}
                            aria-current={!filters.categoryId ? "true" : undefined}
                            className={`flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition ${
                                !filters.categoryId
                                    ? "bg-primary/10 font-semibold text-primary"
                                    : "text-foreground hover:bg-muted"
                            }`}
                        >
                            <span>همهٔ دسته‌ها</span>
                            {!filters.categoryId ? <Check aria-hidden="true" className="size-4" /> : null}
                        </Link>

                        {categoryList.map((category) => {
                            const selected = filters.categoryId === category.id;
                            const isChild = Boolean(category.parentId);

                            return (
                                <Link
                                    key={category.id}
                                    href={buildProductListHref(filters, {
                                        categoryId: selected ? null : category.id,
                                        page: 1,
                                    })}
                                    onClick={onNavigate}
                                    aria-current={selected ? "true" : undefined}
                                    className={`flex min-h-10 items-center justify-between gap-2 rounded-xl py-2 text-sm transition ${
                                        isChild ? "pr-6 pl-3" : "px-3 font-semibold"
                                    } ${
                                        selected
                                            ? "bg-primary/10 font-semibold text-primary"
                                            : "text-foreground hover:bg-muted"
                                    }`}
                                >
                                    <span className="min-w-0 truncate">{category.name}</span>
                                    {selected ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
                                </Link>
                            );
                        })}
                    </nav>
                )}
            </section>

            {selectedCount > 0 ? (
                <Link
                    href={buildProductListHref(filters, {
                        search: null,
                        categoryId: null,
                        page: 1,
                    })}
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
    const activeCount = Number(Boolean(filters.search)) + Number(Boolean(filters.categoryId));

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

            <aside className="sticky top-32 hidden max-h-[calc(100vh-9rem)] w-64 shrink-0 self-start overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-sm lg:block">
                <div className="mb-4 flex items-center gap-2 border-b border-border pb-4">
                    <SlidersHorizontal aria-hidden="true" className="size-4 text-primary" />
                    <h2 className="text-sm font-bold">فیلترها</h2>
                </div>
                <CategoryFilterContent
                    categories={categories}
                    filters={filters}
                    categoryError={categoryError}
                    idPrefix="desktop"
                />
            </aside>

            <dialog
                id="product-filter-dialog"
                ref={dialogRef}
                aria-label="فیلتر محصولات"
                onClick={(event) => {
                    if (event.target === event.currentTarget) {
                        dialogRef.current?.close();
                    }
                }}
                className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(22rem,88vw)] max-w-none border-0 bg-transparent p-0 text-foreground backdrop:bg-slate-950/45"
            >
                <div className="flex h-full flex-col bg-background shadow-2xl">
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
