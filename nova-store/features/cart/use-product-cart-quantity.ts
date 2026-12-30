"use client";

import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

type Cart = ApiSchemas["Cart"];
const activeProductMutations = new Set<string>();
const cartMutationKey = ["cart", "product-quantity"] as const;

export function useProductCartQuantity(productId: string, stock: number) {
    const queryClient = useQueryClient();
    const requestLock = useRef(false);
    const cart = useQuery({
        queryKey: queryKeys.cart(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["CartResponse"]>("/cart")).data.data,
    });
    const item = cart.data?.items.find(cartItem => cartItem.productId === productId);
    const quantity = item?.quantity ?? 0;
    const change = useMutation({
        mutationKey: [...cartMutationKey, productId],
        mutationFn: async (nextQuantity: number) => {
            if (nextQuantity === 0) {
                await getBrowserApiClient().delete(`/cart/items/${encodeURIComponent(productId)}`);
                return null;
            }
            if (quantity === 0) {
                const response = await getBrowserApiClient().post<ApiSchemas["CartResponse"], ApiSchemas["AddCartItemRequest"]>("/cart/items", { body: { productId, quantity: nextQuantity } });
                return response.data.data;
            }
            const response = await getBrowserApiClient().patch<ApiSchemas["CartResponse"], ApiSchemas["UpdateCartItemRequest"]>(`/cart/items/${encodeURIComponent(productId)}`, { body: { quantity: nextQuantity } });
            return response.data.data;
        },
        onSuccess: async nextCart => {
            if (nextCart) queryClient.setQueryData<Cart>(queryKeys.cart(), nextCart);
            else await queryClient.invalidateQueries({ queryKey: queryKeys.cart() });
        },
        onError: () => {
            requestLock.current = false;
            activeProductMutations.delete(productId);
        },
        onSettled: () => {
            requestLock.current = false;
            activeProductMutations.delete(productId);
        },
    });

    const sharedPending = useMutationState({ filters: { mutationKey: [...cartMutationKey, productId], status: "pending" } }).length > 0;

    function setQuantity(nextQuantity: number) {
        if (requestLock.current || activeProductMutations.has(productId) || sharedPending || cart.isPending || cart.isError) return;
        if (nextQuantity < 0 || nextQuantity > stock || nextQuantity === quantity) return;
        requestLock.current = true;
        activeProductMutations.add(productId);
        change.mutate(nextQuantity);
    }

    return {
        quantity,
        isLoading: cart.isPending,
        isPending: change.isPending || sharedPending,
        isCartError: cart.isError,
        isError: cart.isError || change.isError,
        errorMessage: cart.isError ? "وضعیت سبد خرید دریافت نشد؛ دوباره تلاش کنید." : change.isError ? "تغییر تعداد در سبد انجام نشد؛ دوباره تلاش کنید." : null,
        canIncrease: quantity < stock,
        setQuantity,
        refetch: cart.refetch,
    };
}
