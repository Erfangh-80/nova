import { proxyAuthenticated } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const POST = withBffHandler(async (request, context: { params: Promise<{ orderId: string }> }) => {
    const { orderId } = await context.params;
    const path = `/orders/${encodeURIComponent(orderId)}/cancel`;
    return proxyAuthenticated(request, path, "POST");
});
