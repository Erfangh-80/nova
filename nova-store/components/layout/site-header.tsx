import Link from "next/link";
import {
  Heart,
  Menu,
  Search,
  ShoppingCart,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AuthNavLink } from "@/features/auth/components/auth-nav-link";

const navigation = [
  { label: "خانه", href: "/" },
  { label: "محصولات", href: "/products" },
  { label: "جدیدترین محصولات", href: "/products?sort=newest" },
  { label: "ارزان‌ترین محصولات", href: "/products?sort=price_asc" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      {/* ردیف اول */}
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-3 sm:gap-4 sm:px-6 lg:px-8">
        <details className="relative shrink-0 md:hidden">
          <summary
            aria-label="باز کردن منو"
            className="flex size-10 cursor-pointer list-none items-center justify-center rounded-xl transition-colors hover:bg-muted [&::-webkit-details-marker]:hidden"
          >
            <Menu className="size-5" />
          </summary>
          <nav
            aria-label="منوی موبایل"
            className="absolute right-0 top-12 z-50 flex min-w-44 flex-col rounded-xl border border-border bg-background p-2"
          >
            <Link href="/" className="rounded-lg px-3 py-2 text-sm hover:bg-muted">خانه</Link>
            <Link href="/products" className="rounded-lg px-3 py-2 text-sm hover:bg-muted">همه محصولات</Link>
            <Link href="/products?sort=newest" className="rounded-lg px-3 py-2 text-sm hover:bg-muted">جدیدترین محصولات</Link>
            <Link href="/cart" className="rounded-lg px-3 py-2 text-sm hover:bg-muted">سبد خرید</Link>
          </nav>
        </details>

        <Link
          href="/"
          aria-label="NOVA"
          className="flex shrink-0 items-center gap-2"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShoppingCart className="size-5" />
          </span>
          <span className="text-xl font-black sm:text-2xl">NOVA</span>
        </Link>

        <form
          action="/products"
          method="get"
          className="relative mx-auto hidden w-full max-w-2xl md:block"
        >
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            name="search"
            placeholder="جست‌وجوی نام محصول..."
            aria-label="جست‌وجوی محصولات"
            className="h-11 border-transparent bg-muted/70 pr-10"
          />

          <Button
            type="submit"
            size="icon"
            variant="ghost"
            className="absolute left-1 top-1/2 size-9 -translate-y-1/2"
            aria-label="جست‌وجو"
          >
            <Search className="size-4" />
          </Button>
        </form>

        {/* Actions */}
        <div className="mr-auto flex shrink-0 items-center gap-2 md:mr-0">
          <ThemeToggle />

          <AuthNavLink />

          <Link
            href="/cart"
            aria-label="سبد خرید"
            className="relative inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ShoppingCart className="size-4 shrink-0" />
            <span className="hidden sm:inline">سبد خرید</span>
          </Link>

          <Link
            href="/account/wishlist"
            aria-label="علاقه‌مندی‌ها"
            className="hidden size-10 items-center justify-center rounded-xl transition-colors hover:bg-muted lg:inline-flex"
          >
            <Heart className="size-5" />
          </Link>
        </div>
      </div>

      {/* جست‌وجوی موبایل */}
      <div className="border-t border-border md:hidden">
        <form action="/products" method="get" className="relative px-3 py-2 sm:px-6">
          <Search className="absolute right-6 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            name="search"
            placeholder="جست‌وجوی محصولات..."
            aria-label="جست‌وجوی محصولات"
            className="h-10 bg-muted/60 pr-10"
          />
        </form>
      </div>

      {/* نوار ناوبری خنثی */}
      <nav
        aria-label="منوی اصلی"
        className="border-t border-border bg-muted text-foreground"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-3 sm:gap-2 sm:px-6 lg:px-8">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 text-xs font-semibold transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-4 sm:text-sm"
            >
              {item.label}
            </Link>
          ))}

          <span className="mr-auto hidden shrink-0 px-3 text-xs lg:block">
            خرید مطمئن از فروشگاه NOVA
          </span>
        </div>
      </nav>
    </header>
  );
}
