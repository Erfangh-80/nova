import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductCard } from "@/features/products/components/product-card";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductSliderTrack } from "./product-slider-track";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];

type Props = {
    products: Product[];
    hasError?: boolean;
    categories?: Category[];
    title: string;
    eyebrow?: string;
    description?: string;
    emptyMessage?: string;
    seeAllHref?: string;
    minItems?: number;
};

export function ProductSlider({
    products,
    hasError = false,
    categories = [],
    title,
    eyebrow = "کاتالوگ NOVA",
    description,
    emptyMessage = "محصولی برای نمایش در این بخش پیدا نشد.",
    seeAllHref,
    minItems = 1,
}: Props) {
    if (products.length < minItems && !hasError) return null;

    const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
    const heading = (
        <div className="min-w-0">
            <p className="mb-1.5 text-[11px] font-bold text-primary sm:text-xs">
                {eyebrow}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h2 className="text-lg font-black leading-7 sm:text-2xl">
                    {title}
                </h2>
                {seeAllHref ? (
                    <Link
                        href={seeAllHref}
                        className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-primary transition-colors hover:text-primary/75 sm:text-sm"
                    >
                        همهٔ محصولات
                        <ArrowLeft aria-hidden="true" className="size-4" />
                    </Link>
                ) : null}
            </div>
            {description ? (
                <p className="mt-1.5 max-w-2xl text-xs leading-6 text-muted-foreground sm:text-sm">
                    {description}
                </p>
            ) : null}
        </div>
    );

    if (hasError || products.length === 0) {
        return (
            <section aria-label={title} className="rounded-3xl border border-border bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    {heading}
                </div>
                <p
                    role={hasError ? "status" : undefined}
                    className="mt-5 rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center text-sm leading-7 text-muted-foreground"
                >
                    {hasError ? "دریافت محصولات در حال حاضر ممکن نیست." : emptyMessage}
                </p>
            </section>
        );
    }

    return (
        <section aria-label={title}>
            <ProductSliderTrack
                itemCount={products.length}
                itemKey={products.map((product) => product.id).join("|")}
                heading={heading}
                label={title}
            >
                {products.map((product) => (
                    <ProductCard
                        key={product.id}
                        product={product}
                        categoryName={categoryNames.get(product.categoryId)}
                        variant="slider"
                    />
                ))}
            </ProductSliderTrack>
        </section>
    );
}
