import { proxyAuthenticated, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const PATCH = withBffHandler(async (request, context: { params: Promise<{ addressId: string }> }) => {
    const { addressId } = await context.params;
    const path = `/users/me/addresses/${encodeURIComponent(addressId)}/default`;
    return proxyAuthenticated(request, path, "PATCH", await readBody(request));
});
