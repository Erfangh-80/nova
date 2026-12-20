import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import type { Product } from "../types/product";

function formatPrice(price: number) {
    return `${price.toLocaleString("fa-IR")} تومان`;
}

export function ProductCard({ product }: { product: Product }) {
    const discount = Math.round(
        ((product.oldPrice - product.price) / product.oldPrice) * 100,
    );

    return (
        <article className="group min-w-0 overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-1 hover:shadow-lg">
            <Link
                href={`/products/${product.slug}`}
                className="relative block aspect-square overflow-hidden bg-muted/20"
            >
                {discount > 0 && (
                    <span className="absolute right-3 top-3 z-10 rounded-lg bg-destructive px-2 py-1 text-xs font-semibold text-white">
                        {discount.toLocaleString("fa-IR")}٪
                    </span>
                )}

                <Image
                    src={product.images[0]}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-contain p-4 transition duration-300 group-hover:scale-105 sm:p-6"
                />
            </Link>

            <div className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                        {product.category}
                    </span>

                    <span className="flex items-center gap-1 text-xs text-amber-600">
                        <Star className="size-3.5 fill-current" />
                        {product.rating.toLocaleString("fa-IR")}
                    </span>
                </div>

                <Link href={`/products/${product.slug}`}>
                    <h2 className="mt-3 line-clamp-2 min-h-12 text-sm font-semibold leading-6 transition hover:text-primary">
                        {product.name}
                    </h2>
                </Link>

                <div className="mt-4">
                    <p className="text-xs text-muted-foreground line-through">
                        {formatPrice(product.oldPrice)}
                    </p>

                    <p className="mt-1 text-sm font-bold sm:text-base">
                        {formatPrice(product.price)}
                    </p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                    <Link
                        href={`/products/${product.slug}`}
                        className="flex h-10 flex-1 items-center justify-center rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:opacity-90 sm:text-sm"
                    >
                        مشاهده محصول
                    </Link>

                    <button
                        type="button"
                        aria-label="افزودن به علاقه‌مندی‌ها"
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border transition hover:border-destructive hover:text-destructive"
                    >
                        <Heart className="size-4" />
                    </button>
                </div>
            </div>
        </article>
    );
}