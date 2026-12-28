"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, ShoppingCart } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";
import { useFavorites } from "@/features/account/hooks/use-favorites";

export function ProductActions({ product }: { product: ApiSchemas["Product"] }) {
    const queryClient = useQueryClient();
    const favorites = useFavorites();
    const cart = useMutation({
        mutationFn: () => getBrowserApiClient().post<ApiSchemas["CartResponse"], ApiSchemas["AddCartItemRequest"]>("/cart/items", { body: { productId: product.id, quantity: 1 } }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.cart() }),
    });
    const isFavorite = favorites.data?.some((favorite) => favorite.productId === product.id) ?? false;

    return <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <button disabled={!product.isActive || product.stock < 1 || cart.isPending} onClick={() => cart.mutate()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"><ShoppingCart size={17} />{cart.isSuccess ? "به سبد اضافه شد" : cart.isPending ? "در حال افزودن..." : "افزودن به سبد خرید"}</button>
        <button disabled={favorites.mutation.isPending || favorites.isLoading} onClick={() => favorites.toggle(product.id)} aria-pressed={isFavorite} aria-label={isFavorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm disabled:opacity-50"><Heart size={17} className={isFavorite ? "fill-rose-500 text-rose-500" : ""} />{favorites.mutation.isPending ? "در حال ذخیره..." : isFavorite ? "حذف از علاقه‌مندی‌ها" : "علاقه‌مندی"}</button>
        {(cart.isError || favorites.mutation.isError || (favorites.isError && favorites.error)) && <p role="alert" className="text-xs text-rose-600 sm:col-span-2">عملیات انجام نشد؛ وضعیت ورود یا موجودی محصول را بررسی کنید.</p>}
    </div>;
}
