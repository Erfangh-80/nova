"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getBrowserApiClient } from "@/lib/api/browser";
import { useSession } from "@/features/auth/hooks/use-auth";
import { queryKeys } from "@/lib/query/keys";
import type { ApiSchemas } from "@/lib/api/types";

export function useFavorites() {
    const queryClient = useQueryClient();
    const session = useSession();
    const query = useQuery({
        queryKey: queryKeys.favorites(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["FavoriteListResponse"]>("/favorites")).data.data,
        enabled: Boolean(session.data),
    });
    const mutation = useMutation({
        mutationFn: async ({ productId, favorite }: { productId: string; favorite: boolean }) => {
            if (favorite) {
                return getBrowserApiClient().delete(`/favorites/${encodeURIComponent(productId)}`);
            }
            return getBrowserApiClient().post<ApiSchemas["FavoriteResponse"], ApiSchemas["AddFavoriteRequest"]>("/favorites", { body: { productId } });
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.favorites() }),
                queryClient.invalidateQueries({ queryKey: queryKeys.account.profile() }),
            ]);
        },
    });

    function toggle(productId: string) {
        const isFavorite = query.data?.some((favorite) => favorite.productId === productId) ?? false;
        mutation.mutate({ productId, favorite: isFavorite });
    }

    return { ...query, toggle, mutation, session, isLoading: session.isPending || (Boolean(session.data) && query.isPending) };
}
