import Image from "next/image";
import Link from "next/link";
import {
    Heart,
    ShoppingBag,
    Star,
    ArrowUpLeft,
} from "lucide-react";

import type { Product } from "@/features/products/types/product";
import { Button } from "@/components/ui/button";

interface SearchProductCardProps {
    product: Product;
}

const formatPrice = (price: number) =>
    new Intl.NumberFormat("fa-IR").format(price);

export function SearchProductCard({ product }: SearchProductCardProps) {
    const discount =
        product.oldPrice > product.price
            ? Math.round(
                ((product.oldPrice - product.price) / product.oldPrice) * 100,
            )
            : 0;

    return (
        <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-black/4">
            <div className="relative aspect-4/3 overflow-hidden bg-muted/40">
                <Link
                    href={`/products/${product.slug}`}
                    aria-label={`مشاهده ${product.name}`}
                    className="absolute inset-0"
                >
                    <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="object-contain p-5 transition-transform duration-500 group-hover:scale-105"
                    />
                </Link>

                {discount > 0 && (
                    <span className="absolute right-3 top-3 z-10 rounded-lg bg-destructive px-2.5 py-1 text-xs font-bold text-white">
                        {formatPrice(discount)}٪ تخفیف
                    </span>
                )}

                {!product.inStock && (
                    <span className="absolute bottom-3 right-3 z-10 rounded-lg bg-background/90 px-2.5 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                        ناموجود
                    </span>
                )}

                <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label="افزودن به علاقه‌مندی‌ها"
                    className="absolute left-3 top-3 z-10 size-9 rounded-full border border-border/60 bg-background/90 shadow-sm backdrop-blur transition-colors hover:bg-background"
                >
                    <Heart className="size-4" />
                </Button>
            </div>

            <div className="flex flex-1 flex-col p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-muted-foreground">
                        {product.brand}
                    </span>

                    <span className="flex shrink-0 items-center gap-1 text-xs font-medium">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        {formatPrice(product.rating)}
                        <span className="text-muted-foreground">
                            ({formatPrice(product.reviewCount)})
                        </span>
                    </span>
                </div>

                <Link
                    href={`/products/${product.slug}`}
                    className="mb-3 line-clamp-2 min-h-12 text-sm leading-6 font-semibold transition-colors hover:text-primary"
                >
                    {product.name}
                </Link>

                <div className="mt-auto border-t border-border/70 pt-3">
                    <div className="flex min-h-12 flex-col justify-center gap-1">
                        {discount > 0 && (
                            <span className="text-xs text-muted-foreground line-through">
                                {formatPrice(product.oldPrice)} تومان
                            </span>
                        )}

                        <span className="text-base font-bold tracking-tight">
                            {formatPrice(product.price)}
                            <span className="mr-1 text-xs font-normal text-muted-foreground">
                                تومان
                            </span>
                        </span>
                    </div>

                    <Button
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-full"
                    >
                        <Link href={`/products/${product.slug}`}>
                            <span>مشاهده محصول</span>
                            <ArrowUpLeft className="size-4 shrink-0" />
                        </Link>
                    </Button>
                </div>
            </div>
        </article>
    );
}