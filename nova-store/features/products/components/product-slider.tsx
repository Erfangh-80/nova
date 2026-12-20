import Link from "next/link";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";

import { ProductCard } from "@/features/products/components/product-card";
import type { ApiSchemas } from "@/lib/api/types";
import type { ProductSort } from "@/features/products/types/product-list-filters";
import { ProductSliderTrack } from "./product-slider-track";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];

const sortLinks: Array<[ProductSort, string]> = [
    ["newest", "جدیدترین"],
    ["price_asc", "ارزان‌ترین"],
    ["price_desc", "گران‌ترین"],
];

const sortHeadings: Record<ProductSort, string> = {
    newest: "جدیدترین محصولات",
    price_asc: "محصولات ارزان‌تر",
    price_desc: "محصولات گران‌تر",
};

type Props = {
    products: Product[];
    hasError?: boolean;
    categories?: Category[];
    sort?: ProductSort;
    title?: string;
    showSortOptions?: boolean;
    seeAllHref?: string;
};

export function ProductSlider({
    products,
    hasError = false,
    categories = [],
    sort = "newest",
    title,
    showSortOptions = false,
    seeAllHref,
}: Props) {
    const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
    const heading = (
        <div>
            <p className="mb-1 text-xs font-semibold text-primary sm:text-sm">
                از فروشگاه NOVA
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h2 className="text-lg font-black sm:text-2xl">
                    {title ?? sortHeadings[sort]}
                </h2>
                {seeAllHref ? (
                    <Link
                        href={seeAllHref}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline sm:text-sm"
                    >
                        مشاهده همه
                        <ArrowLeft aria-hidden="true" className="size-4" />
                    </Link>
                ) : null}
            </div>
            {showSortOptions ? (
                <nav className="mt-3 flex flex-wrap items-center gap-2" aria-label="مرتب‌سازی محصولات صفحه اصلی">
                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <SlidersHorizontal aria-hidden="true" className="size-3.5" />
                        مرتب‌سازی:
                    </span>
                    {sortLinks.map(([sortOption, label]) => (
                        <Link
                            key={sortOption}
                            href={`/?homeSort=${sortOption}`}
                            aria-current={sortOption === sort ? "page" : undefined}
                            className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition ${
                                sortOption === sort
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-muted-foreground hover:border-primary hover:text-primary"
                            }`}
                        >
                            {label}
                        </Link>
                    ))}
                </nav>
            ) : null}
        </div>
    );

    if (hasError || products.length === 0) {
        return (
            <section aria-label={title ?? sortHeadings[sort]} className="rounded-2xl border border-border bg-card p-6">
                {heading}
                <p role={hasError ? "status" : undefined} className="py-10 text-center text-sm text-muted-foreground">
                    {hasError
                        ? "دریافت محصولات در حال حاضر ممکن نیست."
                        : "محصولی برای نمایش وجود ندارد."}
                </p>
            </section>
        );
    }

    const cards: ReactNode[] = products.map((product) => (
        <ProductCard
            key={product.id}
            product={product}
            categoryName={categoryNames.get(product.categoryId)}
            variant="slider"
        />
    ));

    return (
        <section aria-label={title ?? sortHeadings[sort]}>
            <ProductSliderTrack
                itemCount={products.length}
                itemKey={products.map((product) => product.id).join("|")}
                heading={heading}
                label={title ?? sortHeadings[sort]}
            >
                {cards}
            </ProductSliderTrack>
        </section>
    );
}
