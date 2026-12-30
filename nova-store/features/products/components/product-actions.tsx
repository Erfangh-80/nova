"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/features/account/hooks/use-favorites";
import { ProductCartControl } from "@/features/products/components/product-cart-control";
import type { ApiSchemas } from "@/lib/api/types";

export function ProductActions({ product }: { product: ApiSchemas["Product"] }) {
    const favorites = useFavorites();
    const isFavorite = favorites.data?.some(favorite => favorite.productId === product.id) ?? false;
    return <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <ProductCartControl productId={product.id} productName={product.name} stock={product.stock} isActive={product.isActive && product.status === "PUBLISHED"} />
        <button disabled={favorites.mutation.isPending || favorites.isLoading} onClick={() => favorites.toggle(product.id)} aria-pressed={isFavorite} aria-label={isFavorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm disabled:opacity-50"><Heart size={17} className={isFavorite ? "fill-rose-500 text-rose-500" : ""} />{favorites.mutation.isPending ? "در حال ذخیره..." : isFavorite ? "حذف از علاقه‌مندی‌ها" : "علاقه‌مندی"}</button>
        {favorites.mutation.isError && <p role="alert" className="text-xs text-destructive sm:col-span-2">ذخیرهٔ علاقه‌مندی انجام نشد؛ دوباره تلاش کنید.</p>}
    </div>;
}
