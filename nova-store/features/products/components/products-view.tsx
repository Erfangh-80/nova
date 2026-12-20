import Link from "next/link";
import { ProductCard } from "./product-card";
import type { ApiSchemas } from "@/lib/api/types";

type Product = ApiSchemas["Product"];
type PaginationMeta = ApiSchemas["PaginationMeta"];
type Sort = "newest" | "price_asc" | "price_desc";

export interface ProductListFilters {
    search?: string;
    categoryId?: string;
    sort: Sort;
    page: number;
}

export function ProductsView({
    products,
    meta,
    filters,
    error,
}: {
    products: Product[];
    meta?: PaginationMeta;
    filters: ProductListFilters;
    error?: boolean;
}) {
    function pageHref(page: number): string {
        const query = new URLSearchParams();
        if (filters.search) query.set("search", filters.search);
        if (filters.categoryId) query.set("categoryId", filters.categoryId);
        if (filters.sort !== "newest") query.set("sort", filters.sort);
        query.set("page", String(page));
        return `/products?${query.toString()}`;
    }

    function withoutCategoryHref(): string {
        const query = new URLSearchParams();
        if (filters.search) query.set("search", filters.search);
        if (filters.sort !== "newest") query.set("sort", filters.sort);
        return query.size ? `/products?${query.toString()}` : "/products";
    }

    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                <nav className="text-sm text-muted-foreground" aria-label="مسیر صفحه">
                    <Link href="/">خانه</Link>
                    <span className="mx-2">/</span>
                    <span className="text-foreground">محصولات</span>
                </nav>

                <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold sm:text-3xl">
                            {filters.search ? "نتایج جست‌وجو" : "همه محصولات"}
                        </h1>
                        {filters.search ? (
                            <p className="mt-2 text-sm text-muted-foreground">
                                جست‌وجو برای: {filters.search}
                            </p>
                        ) : (
                            <p className="mt-2 text-sm text-muted-foreground">
                                محصولات فروشگاه NOVA
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <form action="/products" method="get" className="flex gap-2">
                            {filters.categoryId ? (
                                <input type="hidden" name="categoryId" value={filters.categoryId} />
                            ) : null}
                            <input type="hidden" name="sort" value={filters.sort} />
                            <input
                                name="search"
                                defaultValue={filters.search}
                                aria-label="جست‌وجوی محصولات"
                                placeholder="جست‌وجوی نام محصول"
                                className="h-10 w-48 rounded-xl border border-border bg-background px-3 text-sm"
                            />
                            <button className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
                                جست‌وجو
                            </button>
                        </form>
                        <form action="/products" method="get" className="flex items-center gap-2 text-sm text-muted-foreground">
                            {filters.search ? <input type="hidden" name="search" value={filters.search} /> : null}
                            {filters.categoryId ? <input type="hidden" name="categoryId" value={filters.categoryId} /> : null}
                            <label htmlFor="product-sort">مرتب‌سازی</label>
                            <select
                                id="product-sort"
                                name="sort"
                                defaultValue={filters.sort}
                                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                            >
                                <option value="newest">جدیدترین</option>
                                <option value="price_asc">ارزان‌ترین</option>
                                <option value="price_desc">گران‌ترین</option>
                            </select>
                            <button className="h-10 rounded-xl border border-border px-3 text-sm text-foreground hover:bg-muted">
                                اعمال
                            </button>
                        </form>
                    </div>
                </div>

                {error ? (
                    <div role="status" className="mt-8 rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                        دریافت محصولات با خطا مواجه شد. لطفاً دوباره تلاش کنید.
                    </div>
                ) : products.length === 0 ? (
                    <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                        محصولی با این مشخصات پیدا نشد.
                    </div>
                ) : (
                    <>
                        <div className="mt-8 flex items-center justify-between text-sm text-muted-foreground">
                            <span>{meta?.total.toLocaleString("fa-IR") ?? products.length.toLocaleString("fa-IR")} محصول</span>
                            {filters.categoryId ? (
                                <Link href={withoutCategoryHref()} className="text-primary hover:underline">
                                    پاک‌کردن فیلتر دسته‌بندی
                                </Link>
                            ) : null}
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                            {products.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>

                        {meta && meta.totalPages > 1 ? (
                            <nav className="mt-8 flex items-center justify-center gap-4" aria-label="صفحه‌بندی محصولات">
                                {filters.page > 1 ? (
                                    <Link href={pageHref(filters.page - 1)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
                                        صفحهٔ قبل
                                    </Link>
                                ) : null}
                                <span className="text-sm text-muted-foreground">
                                    صفحهٔ {filters.page.toLocaleString("fa-IR")} از {meta.totalPages.toLocaleString("fa-IR")}
                                </span>
                                {filters.page < meta.totalPages ? (
                                    <Link href={pageHref(filters.page + 1)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
                                        صفحهٔ بعد
                                    </Link>
                                ) : null}
                            </nav>
                        ) : null}
                    </>
                )}
            </div>
        </main>
    );
}
