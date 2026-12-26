import "server-only";

import { requestWithAuth } from "./auth";
import { setAuthCookies } from "./cookies";
import { bffJson } from "./handler";
import { isProduction } from "@/lib/config/server-env";
import type { ApiRequestOptions } from "@/lib/api/client";

/** Authenticated, same-origin BFF proxy for a documented Nova API operation. */
export async function proxyAuthenticated(request: Request, path: string, method: NonNullable<ApiRequestOptions["method"]>, body?: unknown): Promise<Response> {
    const result = await requestWithAuth<unknown, unknown>(request, path, { method, ...(body === undefined ? {} : { body }) });
    const response = result.status === 204 ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } }) : bffJson(result.data, { status: result.status });
    if (result.tokens) setAuthCookies(response, result.tokens, isProduction());
    return response;
}

export async function proxyPublic(request: Request, path: string, method: "GET" | "POST", body?: unknown): Promise<Response> {
    const { getNovaApiClient } = await import("@/lib/api/server/client");
    const response = await getNovaApiClient().request<unknown>(path, { method, ...(body === undefined ? {} : { body }) });
    return bffJson(response.data, { status: response.status });
}

export async function readBody(request: Request): Promise<unknown> {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.toLowerCase().startsWith("multipart/form-data")) {
        return request.formData();
    }
    return request.json();
}
