import { proxyAuthenticated } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const GET = withBffHandler(async (request, context: { params: Promise<{ orderId: string }> }) => {
    const { orderId } = await context.params;
    const path = `/orders/${encodeURIComponent(orderId)}`;
    return proxyAuthenticated(request, path, "GET");
});
