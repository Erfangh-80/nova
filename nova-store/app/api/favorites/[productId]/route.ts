import { proxyAuthenticated } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const DELETE = withBffHandler(async (request, context: { params: Promise<{ productId: string }> }) => {
    const { productId } = await context.params;
    const path = `/favorites/${encodeURIComponent(productId)}`;
    return proxyAuthenticated(request, path, "DELETE");
});
