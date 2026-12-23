import { proxyAuthenticated, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const DELETE = withBffHandler(async (request, context: { params: Promise<{ productId: string }> }) => {
    const { productId } = await context.params;
    const path = `/cart/items/${encodeURIComponent(productId)}`;
    return proxyAuthenticated(request, path, "DELETE");
});

export const PATCH = withBffHandler(async (request, context: { params: Promise<{ productId: string }> }) => {
    const { productId } = await context.params;
    const path = `/cart/items/${encodeURIComponent(productId)}`;
    return proxyAuthenticated(request, path, "PATCH", await readBody(request));
});
