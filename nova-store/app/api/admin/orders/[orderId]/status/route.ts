import { requestWithAuth } from "@/lib/api/bff/auth";
import { setAuthCookies } from "@/lib/api/bff/cookies";
import { bffJson, withBffHandler } from "@/lib/api/bff/handler";
import { isProduction } from "@/lib/config/server-env";
import type { ApiSchemas } from "@/lib/api/types";

export const PATCH = withBffHandler(async (request, context: { params: Promise<{ orderId: string }> }) => {
    const { orderId } = await context.params;
    const body: unknown = await request.json();
    const result = await requestWithAuth<{ data: ApiSchemas["Order"] }, unknown>(request, `/admin/orders/${encodeURIComponent(orderId)}/status`, { method: "PATCH", body });
    const response = bffJson(result.data);
    if (result.tokens) setAuthCookies(response, result.tokens, isProduction());
    return response;
});
