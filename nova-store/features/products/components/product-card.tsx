import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductImageView } from "./product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { formatPrice } from "@/features/products/utils/format-price";
import { ProductFavoriteButton } from "@/features/products/components/product-favorite-button";
import { ProductCartControl } from "@/features/products/components/product-cart-control";
import { productAvailabilityColor } from "@/features/orders/status-colors";
import type { ApiSchemas } from "@/lib/api/types";

type Product = ApiSchemas["Product"];

export function ProductCard({
    product,
    categoryName,
    variant = "grid",
}: {
    product: Product;
    categoryName?: string;
    variant?: "grid" | "slider";
}) {
    const productHref = `/products/${encodeURIComponent(product.id)}`;
    const isSlider = variant === "slider";
    const primaryImage = primaryProductImage(product.images);
    const available = product.stock > 0 && product.isActive && product.status === "PUBLISHED";

    return (
        <article
            data-product-slide={isSlider ? "true" : undefined}
            className={`group flex min-w-0 flex-col overflow-hidden border-border bg-card transition duration-200 ${
                isSlider
                    ? "w-[82%] min-h-full shrink-0 snap-start border-l p-3 sm:w-1/2 sm:p-4 lg:w-1/3 xl:w-1/4"
                    : "rounded-2xl border hover:border-primary/25"
            }`}
        >
            <div className="relative aspect-square overflow-hidden bg-muted/20">
                <Link
                    href={productHref}
                    aria-label={`مشاهده ${product.name}`}
                    className="absolute inset-0 block"
                >
                    <ProductImageView image={primaryImage} productName={product.name} sizes="(max-width: 640px) 82vw, (max-width: 1024px) 50vw, 25vw" />
                </Link>
                <ProductFavoriteButton productId={product.id} productName={product.name} />
            </div>

            <div className="p-3 sm:p-4">
                <div className="flex min-h-6 items-center justify-between gap-2">
                    {categoryName ? (
                        <span className="max-w-[60%] truncate rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                            {categoryName}
                        </span>
                    ) : <span />}
                    <span className={`rounded-full border px-2 py-1 text-[11px] ${available ? productAvailabilityColor.available : productAvailabilityColor.unavailable}`}>
                        {product.stock > 0 && product.isActive && product.status === "PUBLISHED" ? "موجود" : "ناموجود"}
                    </span>
                </div>

                <Link href={productHref}>
                    <h2 className="mt-3 line-clamp-2 min-h-12 text-sm font-semibold leading-6 transition hover:text-primary">
                        {product.name}
                    </h2>
                </Link>

                {!isSlider && product.description ? (
                    <p className="mt-2 line-clamp-2 min-h-10 text-[11px] leading-5 text-muted-foreground">
                        {product.description}
                    </p>
                ) : null}

                <p className="mt-auto pt-4 text-sm font-bold sm:text-base">
                    {formatPrice(product.price)}
                    <span className="mr-1 text-xs font-normal text-muted-foreground">
                        تومان
                    </span>
                </p>

                <ProductCartControl productId={product.id} productName={product.name} stock={product.stock} isActive={product.isActive && product.status === "PUBLISHED"} className="mt-3" />

                <Link
                    href={productHref}
                    className="mt-3 flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:opacity-90 sm:text-sm"
                >
                    مشاهده محصول
                    <ArrowLeft className="size-4" />
                </Link>
            </div>
        </article>
    );
}
