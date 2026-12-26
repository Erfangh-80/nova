"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/features/account/hooks/use-favorites";

export function ProductFavoriteButton({ productId, productName }: { productId: string; productName: string }) {
    const favorites = useFavorites();
    const isFavorite = favorites.data?.some((favorite) => favorite.productId === productId) ?? false;
    return <div className="absolute left-3 top-3 z-10">
        <button
            type="button"
            aria-label={isFavorite ? `حذف ${productName} از علاقه‌مندی‌ها` : `افزودن ${productName} به علاقه‌مندی‌ها`}
            aria-pressed={isFavorite}
            disabled={favorites.isLoading || favorites.mutation.isPending}
            onClick={() => favorites.toggle(productId)}
            className="flex size-10 items-center justify-center rounded-full border border-border bg-background/95 text-muted-foreground shadow-sm transition hover:text-rose-500 disabled:opacity-60"
        ><Heart size={18} className={isFavorite ? "fill-rose-500 text-rose-500" : ""} /></button>
        {favorites.mutation.isError && <span role="alert" className="absolute left-0 top-11 w-48 rounded-lg bg-background p-2 text-right text-xs text-rose-600 shadow-lg">ذخیرهٔ علاقه‌مندی انجام نشد.</span>}
    </div>;
}
