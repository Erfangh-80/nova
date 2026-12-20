"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getBrowserApiClient } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import type { ApiSchemas } from "@/lib/api/types";
import { clearQueryCache } from "@/lib/query/client";
import { queryKeys } from "@/lib/query/keys";

export type PublicUser = ApiSchemas["PublicUser"];

type MeResponse = { data: PublicUser };
type LoginResponse = { data: { user: PublicUser } };
type RegisterResponse = { data: PublicUser };

async function fetchCurrentUser(): Promise<PublicUser | null> {
    try {
        const response =
            await getBrowserApiClient().get<MeResponse>("/auth/me");
        return response.data.data;
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            return null;
        }

        throw error;
    }
}

/**
 * Reads the signed-in user from GET /api/auth/me. The request never contains
 * tokens; the browser sends HttpOnly cookies automatically.
 */
export function useSession() {
    return useQuery({
        queryKey: queryKeys.auth.session(),
        queryFn: fetchCurrentUser,
    });
}

export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: ApiSchemas["LoginRequest"]) =>
            getBrowserApiClient().post<
                LoginResponse,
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
        mutationFn: (credentials: ApiSchemas["RegisterRequest"]) =>
            getBrowserApiClient().post<
                RegisterResponse,
                ApiSchemas["RegisterRequest"]
            >("/auth/register", { body: credentials }),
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

    return useMutation({
        mutationFn: () =>
            getBrowserApiClient().post<undefined>("/auth/logout"),
        onSettled: () => {
            clearQueryCache(queryClient);
            queryClient.setQueryData(queryKeys.auth.session(), null);
        },
    });
}
