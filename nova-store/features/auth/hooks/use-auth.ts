"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getBrowserApiClient } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import type { ApiSchemas } from "@/lib/api/types";
import { clearQueryCache } from "@/lib/query/client";
import { queryKeys } from "@/lib/query/keys";

export type PublicUser = ApiSchemas["PublicUser"];
type LoginBffResponse = { data: { user: PublicUser } };
type MeResponse = ApiSchemas["PublicUserResponse"];
type RegisterBffResponse = ApiSchemas["PublicUserResponse"];

async function fetchCurrentUser(): Promise<PublicUser | null> {
    try {
        const response = await getBrowserApiClient().get<MeResponse>("/auth/me");
        return response.data.data;
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            return null;
        }

        throw error;
    }
}

/**
 * Session state comes only from the BFF. Browser requests include HttpOnly
 * cookies automatically; token values are never read by this hook.
 */
export function useSession() {
    const queryClient = useQueryClient();
    const query = useQuery({
        queryKey: queryKeys.auth.session(),
        queryFn: fetchCurrentUser,
        staleTime: 0,
        refetchOnWindowFocus: true,
    });

    useEffect(() => {
        if (!query.isSuccess || query.data !== null) return;
        const hasPrivateData = queryClient.getQueryCache().getAll().some(
            (entry) => entry.queryKey[0] !== "auth",
        );
        if (hasPrivateData) {
            clearQueryCache(queryClient);
            queryClient.setQueryData(queryKeys.auth.session(), null);
        }
    }, [query.data, query.isSuccess, queryClient]);

    return query;
}

export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: ApiSchemas["LoginRequest"]) =>
            getBrowserApiClient().post<
                LoginBffResponse,
                ApiSchemas["LoginRequest"]
            >("/auth/login", { body: credentials }),
        onSuccess: (response) => {
            clearQueryCache(queryClient);
            queryClient.setQueryData(
                queryKeys.auth.session(),
                response.data.data.user,
            );
        },
    });
}

export function useRegister() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (credentials: ApiSchemas["RegisterRequest"]) => {
            await getBrowserApiClient().post<
                RegisterBffResponse,
                ApiSchemas["RegisterRequest"]
            >("/auth/register", { body: credentials });

            // Registration intentionally does not create a backend session;
            // establish one through the existing login BFF route afterward.
            return getBrowserApiClient().post<
                LoginBffResponse,
                ApiSchemas["LoginRequest"]
            >("/auth/login", { body: credentials });
        },
        onSuccess: (response) => {
            clearQueryCache(queryClient);
            queryClient.setQueryData(
                queryKeys.auth.session(),
                response.data.data,
            );
        },
    });
}

export function useLogout() {
    const queryClient = useQueryClient();

    function clearSession() {
        clearQueryCache(queryClient);
        queryClient.setQueryData(queryKeys.auth.session(), null);
    }

    return useMutation({
        mutationFn: () =>
            getBrowserApiClient().post<undefined>("/auth/logout"),
        onMutate: clearSession,
        onSettled: clearSession,
    });
}
