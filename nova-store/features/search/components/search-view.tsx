import Link from "next/link";
import {
    ArrowDownWideNarrow,
    ChevronLeft,
    Grid2X2,
    LayoutList,
    Search,
    SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchFilters } from "@/features/search/components/search-filters";
import { SearchProductCard } from "@/features/search/components/search-product-card";
import type { Product } from "@/features/products/types/product";

interface SearchViewProps {
    products: Product[];
}

const formatNumber = (value: number) =>
    new Intl.NumberFormat("fa-IR").format(value);

const sortOptions = ["مرتبط‌ترین", "جدیدترین", "پرفروش‌ترین", "ارزان‌ترین", "گران‌ترین"];

export function SearchView({ products }: SearchViewProps) {
    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                {/* Breadcrumb */}
                <nav
                    aria-label="مسیر صفحه"
                    className="mb-7 flex items-center gap-1.5 text-xs text-muted-foreground"
                >
                    <Link href="/" className="transition-colors hover:text-foreground">
                        خانه
                    </Link>

                    <ChevronLeft className="size-3.5" />

                    <span className="font-medium text-foreground">جستجوی محصولات</span>
                </nav>

                {/* Search content */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
                    {/* Sidebar */}
                    <div className="hidden lg:block">
                        <SearchFilters />
                    </div>

                    {/* Results */}
                    <section className="min-w-0">
                        {/* Results toolbar */}
                        <div className="mb-5 rounded-2xl border border-border bg-card p-4">
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="font-semibold">همه محصولات</h2>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            نمایش {formatNumber(products.length)} محصول
                                        </p>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="gap-2 rounded-xl lg:hidden"
                                    >
                                        <SlidersHorizontal className="size-4" />
                                        فیلترها
                                    </Button>
                                </div>

                                <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                                        <ArrowDownWideNarrow className="size-4 shrink-0 text-muted-foreground" />

                                        <span className="shrink-0 text-xs text-muted-foreground">
                                            مرتب‌سازی:
                                        </span>

                                        {sortOptions.map((option, index) => (
                                            <button
                                                key={option}
                                                type="button"
                                                className={`shrink-0 rounded-lg px-3 py-2 text-xs transition-colors ${index === 0
                                                    ? "bg-primary text-primary-foreground"
                                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="hidden shrink-0 items-center gap-1 sm:flex">
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="icon"
                                            aria-label="نمایش شبکه‌ای"
                                            className="size-9 rounded-lg"
                                        >
                                            <Grid2X2 className="size-4" />
                                        </Button>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label="نمایش فهرستی"
                                            className="size-9 rounded-lg"
                                        >
                                            <LayoutList className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Active filter preview */}
                        <div className="mb-5 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                                پیشنهاد برای شما
                            </span>

                            {["محصولات دیجیتال", "انتخاب‌های محبوب"].map((item) => (
                                <span
                                    key={item}
                                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground"
                                >
                                    {item}
                                </span>
                            ))}
                        </div>

                        {/* Products grid */}
                        {products.length > 0 ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                                {products.map((product) => (
                                    <SearchProductCard key={product.id} product={product} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-5 text-center">
                                <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
                                    <Search className="size-6 text-muted-foreground" />
                                </span>

                                <h3 className="font-semibold">محصولی برای نمایش وجود ندارد</h3>

                                <p className="mt-2 text-sm text-muted-foreground">
                                    در حال حاضر محصولی در این بخش ثبت نشده است.
                                </p>

                                <Button variant="outline" className="mt-5 rounded-xl">
                                    <Link href="/">بازگشت به صفحه اصلی</Link>
                                </Button>
                            </div>
                        )}

                        {/* Pagination UI */}
                        {products.length > 0 && (
                            <div className="mt-8 flex items-center justify-center gap-2 pb-8">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="صفحه قبلی"
                                    className="size-9 rounded-lg"
                                    disabled
                                >
                                    <ChevronLeft className="size-4 rotate-180" />
                                </Button>

                                {[1, 2, 3].map((page) => (
                                    <Button
                                        key={page}
                                        type="button"
                                        variant={page === 1 ? "default" : "outline"}
                                        className="size-9 rounded-lg p-0"
                                        aria-label={`صفحه ${page}`}
                                    >
                                        {formatNumber(page)}
                                    </Button>
                                ))}

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="صفحه بعدی"
                                    className="size-9 rounded-lg"
                                >
                                    <ChevronLeft className="size-4" />
                                </Button>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}