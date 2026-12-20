import { renderToStaticMarkup } from "react-dom/server";
import { useQueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { QueryProvider } from "@/components/providers/query-provider";
import { ApiError } from "@/lib/api/errors";
import {
    clearQueryCache,
    createQueryClient,
    shouldRetryQuery,
} from "@/lib/query/client";
import { queryKeys } from "@/lib/query/keys";

function apiError(status: number): ApiError {
    return new ApiError({
        status,
        code: "TEST",
        message: "test",
    });
}

describe("query client", () => {
    it("creates a new QueryClient with safe defaults", () => {
        const first = createQueryClient();
        const second = createQueryClient();

        expect(first).not.toBe(second);

        const queries = first.getDefaultOptions().queries;
        const mutations = first.getDefaultOptions().mutations;

        expect(queries?.staleTime).toBe(30_000);
        expect(queries?.gcTime).toBe(5 * 60_000);
        expect(queries?.refetchOnWindowFocus).toBe(false);
        expect(queries?.retry).toBe(shouldRetryQuery);
        expect(mutations?.retry).toBe(false);
    });

    it("retries network and 5xx queries only once", () => {
        expect(shouldRetryQuery(0, apiError(0))).toBe(true);
        expect(shouldRetryQuery(0, apiError(500))).toBe(true);
        expect(shouldRetryQuery(1, apiError(500))).toBe(false);
        expect(shouldRetryQuery(0, apiError(400))).toBe(false);
        expect(shouldRetryQuery(0, apiError(401))).toBe(false);
        expect(shouldRetryQuery(0, apiError(404))).toBe(false);
        expect(shouldRetryQuery(0, new Error("other"))).toBe(false);
    });

    it("organizes query keys by feature", () => {
        expect(queryKeys.auth.session()).toEqual(["auth", "session"]);
    });

    it("clears private cached query data on session change", () => {
        const client = createQueryClient();
        client.setQueryData(["orders", "list"], [{ id: "private-order" }]);
        client.setQueryData(["favorites", "list"], ["private-favorite"]);

        expect(client.getQueryData(["orders", "list"])).toBeDefined();

        clearQueryCache(client);

        expect(client.getQueryData(["orders", "list"])).toBeUndefined();
        expect(client.getQueryData(["favorites", "list"])).toBeUndefined();
        expect(client.getQueryCache().getAll()).toHaveLength(0);
    });

    it("provides a QueryClient through the provider during rendering", () => {
        function Probe() {
            const client = useQueryClient();
            return <span>{client ? "connected" : "missing"}</span>;
        }

        const html = renderToStaticMarkup(
            <QueryProvider>
                <Probe />
            </QueryProvider>,
        );

        expect(html).toContain("connected");
    });
});
