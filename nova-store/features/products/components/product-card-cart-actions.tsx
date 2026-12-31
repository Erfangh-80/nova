"use client";

import Link from "next/link";
import { Check, Eye, LoaderCircle, Plus } from "lucide-react";
import { useProductCartQuantity } from "@/features/cart/use-product-cart-quantity";
import { productDetailHref } from "@/features/products/utils/product-detail-url";

export function ProductCardCartActions({
    productId,
    productSlug,
    productName,
    stock,
    isActive,
}: {
    productId: string;
    productSlug?: string;
    productName: string;
    stock: number;
    isActive: boolean;
}) {
    const cart = useProductCartQuantity(productId, stock);
    const available = isActive && stock > 0;
    const productHref = productDetailHref(productSlug);
    const disabled = !available || cart.isLoading || cart.isCartError || cart.isPending || !cart.canIncrease;
    const label = `افزودن ${productName} به سبد خرید`;

    return <div className="mt-3 flex min-h-11 items-center justify-end gap-2">
        {productHref ? <Link
            href={productHref}
            aria-label={`مشاهدهٔ ${productName}`}
            title={`مشاهدهٔ ${productName}`}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
            <Eye aria-hidden="true" className="size-[18px]" />
        </Link> : null}
        <button
            type="button"
            disabled={disabled}
            aria-label={label}
            title={cart.quantity > 0 ? `افزودن ${productName} به سبد خرید` : available ? label : "ناموجود"}
            onClick={() => cart.setQuantity(cart.quantity + 1)}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {cart.isLoading || cart.isPending ? <LoaderCircle aria-hidden="true" className="size-[18px] animate-spin motion-reduce:animate-none" /> : cart.quantity > 0 ? <Check aria-hidden="true" className="size-[18px]" /> : <Plus aria-hidden="true" className="size-[18px]" />}
        </button>
        <span className="sr-only" role={cart.isError ? "alert" : "status"} aria-live="polite">
            {cart.isError ? cart.errorMessage : cart.isLoading ? "در حال دریافت سبد خرید" : cart.isPending ? `در حال افزودن ${productName} به سبد خرید` : cart.quantity > 0 ? `${productName} در سبد خرید است` : ""}
        </span>
    </div>;
}
