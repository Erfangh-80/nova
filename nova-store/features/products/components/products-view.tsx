import Link from "next/link";
import { Search, X } from "lucide-react";

import { ProductFilterSidebar } from "@/features/products/components/product-filter-sidebar";
import { ProductSortControl } from "@/features/products/components/product-sort-control";
import { ProductCard } from "@/features/products/components/product-card";
import type { ProductListFilters, ProductPriceBounds } from "@/features/products/types/product-list-filters";
import {
    buildProductListHref,
    getActiveProductFilterCount,
    formatIntegerToman,
    getProductPriceBounds,
    hasActiveProductFilters,
    toIntegerToman,
} from "@/features/products/utils/product-list-query";
import type { ApiSchemas } from "@/lib/api/types";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];
type PaginationMeta = ApiSchemas["PaginationMeta"];

export function ProductsView({
    products,
    meta,
    priceBounds: suppliedPriceBounds,
    categories,
    categoryError,
    filters,
    error,
}: {
    products: Product[];
    meta?: PaginationMeta;
    priceBounds?: ProductPriceBounds;
    categories: Category[];
    categoryError?: boolean;
    filters: ProductListFilters;
    error?: boolean;
}) {
    const selectedCategories = filters.categoryIds.map((categoryId) =>
        categories.find((category) => category.id === categoryId)
        ?? { id: categoryId, name: "دستهٔ انتخاب‌شده" },
    );
    const hasActiveFilters = hasActiveProductFilters(filters);
    const activeFilterCount = getActiveProductFilterCount(filters);
    const minPrice = filters.minPrice ? toIntegerToman(filters.minPrice) : undefined;
    const maxPrice = filters.maxPrice ? toIntegerToman(filters.maxPrice) : undefined;
    const priceDescription = minPrice && maxPrice
        ? `قیمت: ${formatIntegerToman(minPrice)} تا ${formatIntegerToman(maxPrice)} تومان`
        : minPrice
            ? `از ${formatIntegerToman(minPrice)} تومان`
            : maxPrice
                ? `تا ${formatIntegerToman(maxPrice)} تومان`
                : "";
    const totalPages = meta?.totalPages ?? 0;
    const priceBounds = suppliedPriceBounds ?? getProductPriceBounds(products.map((product) => product.price));

    function pageHref(page: number): string {
        return buildProductListHref(filters, { page });
    }

    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                <nav className="text-sm text-muted-foreground" aria-label="مسیر صفحه">
                    <Link href="/">خانه</Link>
                    <span className="mx-2">/</span>
                    <span className="text-foreground">محصولات</span>
                </nav>

                <header className="mt-6 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
                    <div>
                        <p className="mb-1 text-xs font-semibold text-primary">کاتالوگ NOVA</p>
                        <h1 className="text-2xl font-black sm:text-3xl">
                            {filters.search ? "نتایج جست‌وجو" : "همه محصولات"}
                        </h1>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                        <form action="/products" method="get" className="flex min-w-0 gap-2">
                            {filters.categoryIds.map((categoryId) => (
                                <input key={categoryId} type="hidden" name="categoryIds" value={categoryId} />
                            ))}
                            {filters.minPrice !== undefined ? <input type="hidden" name="minPrice" value={filters.minPrice} /> : null}
                            {filters.maxPrice !== undefined ? <input type="hidden" name="maxPrice" value={filters.maxPrice} /> : null}
                            <input type="hidden" name="sort" value={filters.sort} />
                            <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                                <span className="sr-only">جست‌وجوی محصولات</span>
                                <Search aria-hidden="true" className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    name="search"
                                    type="search"
                                    maxLength={100}
                                    defaultValue={filters.search}
                                    placeholder="نام محصول را جست‌وجو کنید"
                                    className="h-11 w-full rounded-xl border border-input bg-background pr-10 pl-3 text-sm outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15"
                                />
                            </label>
                            <button type="submit" className="h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">
                                جست‌وجو
                            </button>
                        </form>

                        <ProductSortControl filters={filters} />
                    </div>
                </header>

                <div className="mt-7 flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-7">
                    <ProductFilterSidebar
                        categories={categories}
                        categoryError={categoryError}
                        filters={filters}
                        priceBounds={priceBounds}
                    />

                    <section aria-label="فهرست محصولات" className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
                            <p className="text-sm text-muted-foreground">
                                <span className="font-bold text-foreground">
                                    {(meta?.total ?? products.length).toLocaleString("fa-IR")}
                                </span>{" "}
                                محصول
                                {activeFilterCount > 0 ? <span className="mr-2 rounded-full bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary">{activeFilterCount.toLocaleString("fa-IR")} فیلتر فعال</span> : null}
                            </p>
                            {hasActiveFilters ? (
                                <Link
                                    href={buildProductListHref(filters, {
                                        search: null,
                                        categoryIds: null,
                                        minPrice: null,
                                        maxPrice: null,
                                        sort: "newest",
                                        page: 1,
                                    })}
                                    className="text-xs font-semibold text-primary transition hover:underline"
                                >
                                    پاک‌کردن همهٔ فیلترها
                                </Link>
                            ) : null}
                        </div>

                        {hasActiveFilters ? (
                            <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="فیلترهای فعال">
                                {filters.search ? (
                                    <Link
                                        href={buildProductListHref(filters, { search: null, page: 1 })}
                                        className="inline-flex min-h-9 items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10"
                                    >
                                        <span>جست‌وجو: {filters.search}</span>
                                        <X aria-hidden="true" className="size-3.5" />
                                        <span className="sr-only">حذف فیلتر جست‌وجو</span>
                                    </Link>
                                ) : null}
                                {selectedCategories.map((category) => (
                                    <Link
                                        key={category.id}
                                        href={buildProductListHref(filters, {
                                            categoryIds: filters.categoryIds.filter((id) => id !== category.id),
                                            page: 1,
                                        })}
                                        className="inline-flex min-h-9 items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10"
                                    >
                                        <span>دسته: {category.name}</span>
                                        <X aria-hidden="true" className="size-3.5" />
                                        <span className="sr-only">حذف فیلتر دسته‌بندی {category.name}</span>
                                    </Link>
                                ))}
                                {priceDescription ? (
                                    <Link
                                        href={buildProductListHref(filters, { minPrice: null, maxPrice: null, page: 1 })}
                                        className="inline-flex min-h-9 items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10"
                                    >
                                        <span>{priceDescription}</span>
                                        <X aria-hidden="true" className="size-3.5" />
                                        <span className="sr-only">حذف فیلتر قیمت</span>
                                    </Link>
                                ) : null}
                            </div>
                        ) : null}

                        {error ? (
                            <div role="status" className="mt-5 rounded-2xl border border-border bg-card p-10 text-center text-sm leading-7 text-muted-foreground">
                                دریافت محصولات با خطا مواجه شد. لطفاً کمی بعد دوباره تلاش کنید.
                            </div>
                        ) : products.length === 0 ? (
                            <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
                                <h2 className="font-bold">محصولی با این مشخصات پیدا نشد</h2>
                                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                                    فیلترها را تغییر دهید یا همهٔ فیلترها را پاک کنید.
                                </p>
                                {hasActiveFilters ? (
                                    <Link
                                        href={buildProductListHref(filters, {
                                            search: null,
                                            categoryIds: null,
                                            minPrice: null,
                                            maxPrice: null,
                                            sort: "newest",
                                            page: 1,
                                        })}
                                        className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
                                    >
                                        پاک‌کردن فیلترها
                                    </Link>
                                ) : null}
                            </div>
                        ) : (
                            <>
                                <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3 2xl:grid-cols-4">
                                    {products.map((product) => (
                                        <ProductCard key={product.id} product={product} />
                                    ))}
                                </div>

                                {meta && totalPages > 1 ? (
                                    <nav className="mt-8 flex flex-wrap items-center justify-center gap-3" aria-label="صفحه‌بندی محصولات">
                                        {filters.page > 1 ? (
                                            <Link href={pageHref(filters.page - 1)} className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium transition hover:border-primary/40 hover:text-primary">
                                                صفحهٔ قبل
                                            </Link>
                                        ) : null}
                                        <span className="px-2 text-sm text-muted-foreground">
                                            صفحهٔ {filters.page.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")}
                                        </span>
                                        {filters.page < totalPages ? (
                                            <Link href={pageHref(filters.page + 1)} className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium transition hover:border-primary/40 hover:text-primary">
                                                صفحهٔ بعد
                                            </Link>
                                        ) : null}
                                    </nav>
                                ) : null}
                            </>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}
