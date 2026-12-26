import Link from "next/link";
import { ArrowLeft, Search, ShoppingCart } from "lucide-react";

import { CategoryNavigation } from "@/components/layout/category-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AuthNavLink } from "@/features/auth/components/auth-nav-link";
import { getAllPublicCategories } from "@/lib/api/server/catalog";
import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];

export async function SiteHeader() {
    let categories: Category[] = [];
    let categoryError = false;
    try {
        categories = await getAllPublicCategories();
    } catch {
        categoryError = true;
    }

    const visibleCategories = categories.filter((category) => category.parentId === null).slice(0, 4);

    return (
        <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
            <div className="border-b border-border bg-muted/60">
                <div className="mx-auto flex min-h-8 max-w-7xl items-center justify-between gap-3 px-4 text-[11px] text-muted-foreground sm:px-6 lg:px-8">
                    <span className="font-medium">فروشگاه آنلاین NOVA</span>
                    <Link href="/products" className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-primary">
                        مشاهدهٔ کاتالوگ محصولات
                        <ArrowLeft aria-hidden="true" className="size-3" />
                    </Link>
                </div>
            </div>

            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-x-8 lg:px-8 lg:py-4">
                <Link href="/" aria-label="صفحهٔ اصلی NOVA" className="order-1 inline-flex shrink-0 items-center gap-2.5">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground sm:size-12">
                        <ShoppingCart aria-hidden="true" className="size-[21px]" />
                    </span>
                    <span>
                        <span className="block text-xl font-black leading-none tracking-tight sm:text-2xl">NOVA</span>
                        <span className="mt-1 hidden text-[10px] font-medium text-muted-foreground sm:block">فروشگاه آنلاین</span>
                    </span>
                </Link>

                <form action="/products" method="get" role="search" className="order-3 relative basis-full lg:order-2 lg:mx-5 lg:min-w-48 lg:flex-1 lg:basis-auto">
                    <label htmlFor="store-search" className="sr-only">جست‌وجو در محصولات</label>
                    <Search aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
                    <input
                        id="store-search"
                        type="search"
                        name="search"
                        maxLength={100}
                        placeholder="نام محصول یا چیزی که دنبالش هستید..."
                        className="h-12 w-full rounded-2xl border border-input bg-muted/50 pr-11 pl-14 text-sm outline-none transition-colors placeholder:text-muted-foreground/80 focus:border-primary/50 focus:bg-background focus:ring-3 focus:ring-primary/10"
                    />
                    <button type="submit" aria-label="جست‌وجو" className="absolute left-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                        <ArrowLeft aria-hidden="true" className="size-4" />
                    </button>
                </form>

                <div className="order-2 flex shrink-0 items-center gap-2 lg:order-3">
                    <div className="hidden lg:block"><ThemeToggle /></div>
                    <AuthNavLink compact />
                    <Link
                        href="/cart"
                        aria-label="سبد خرید"
                        className="inline-flex size-11 items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:w-auto sm:px-3"
                    >
                        <ShoppingCart aria-hidden="true" className="size-[18px] shrink-0" />
                        <span className="hidden text-sm font-semibold sm:inline">سبد خرید</span>
                    </Link>
                </div>
            </div>

            <nav aria-label="ناوبری فروشگاه" className="border-t border-border bg-background">
                <div className="mx-auto hidden min-h-12 max-w-7xl items-center gap-1 px-4 sm:px-6 md:flex lg:px-8">
                    <Link href="/" className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-muted hover:text-primary active:bg-primary/10 active:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">خانه</Link>
                    <Link href="/products" className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-muted hover:text-primary active:bg-primary/10 active:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">همهٔ محصولات</Link>
                    <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                    {visibleCategories.map((category) => (
                        <Link
                            key={category.id}
                            href={`/products?categoryId=${encodeURIComponent(category.id)}`}
                            className="hidden min-h-10 max-w-40 shrink-0 items-center truncate rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-primary active:bg-primary/10 active:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 lg:inline-flex"
                        >
                            {category.name}
                        </Link>
                    ))}
                    <CategoryNavigation categories={categories} hasError={categoryError} />
                    <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                    <Link href="/products?sort=newest" className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-muted hover:text-primary active:bg-primary/10 active:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">جدیدترین‌ها</Link>
                    <Link href="/products?sort=price_asc" className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-muted hover:text-primary active:bg-primary/10 active:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">ارزان‌ترها</Link>
                </div>

                <div className="mx-auto flex min-h-12 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:hidden lg:px-8">
                    <CategoryNavigation categories={categories} hasError={categoryError} />
                    <div className="flex items-center gap-1">
                        <Link href="/products" className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-primary active:bg-primary/10 active:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">محصولات</Link>
                        <Link href="/products?sort=newest" className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-primary active:bg-primary/10 active:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">تازه‌ها</Link>
                    </div>
                </div>
            </nav>
        </header>
    );
}
