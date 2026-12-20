import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/errors";

const STALE_TIME = 30_000;
const GC_TIME = 5 * 60_000;

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
    if (failureCount >= 1) {
        return false;
    }

    if (!(error instanceof ApiError)) {
        return false;
    }

    // Retry network failures and upstream 5xx responses once. Do not retry
    // validation, auth, permission, not-found, or conflict errors.
    return error.status === 0 || error.status >= 500;
}

/**
 * Removes all private server-state data from the browser cache. Call this when
 * the session changes or ends.
 */
export function clearQueryCache(client: QueryClient): void {
    client.clear();
}

export function createQueryClient(): QueryClient {
    return new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: STALE_TIME,
                gcTime: GC_TIME,
                retry: shouldRetryQuery,
                refetchOnWindowFocus: false,
            },
            mutations: {
                retry: false,
            },
        },
    });
}
