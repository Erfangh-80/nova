import { proxyAuthenticated, proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { revalidateProductCatalog } from "@/lib/api/bff/product-image-proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

type Context = { params: Promise<{ id: string }> };

export const GET = withBffHandler(async (request, context: Context) => proxyPublic(request, `/products/${encodeURIComponent((await context.params).id)}`, "GET"));
export const PATCH = withBffHandler(async (request, context: Context) => {
    const { id } = await context.params;
    const response = await proxyAuthenticated(request, `/products/${encodeURIComponent(id)}`, "PATCH", await readBody(request));
    if (response.ok) revalidateProductCatalog(id);
    return response;
});
export const DELETE = withBffHandler(async (request, context: Context) => {
    const { id } = await context.params;
    const response = await proxyAuthenticated(request, `/products/${encodeURIComponent(id)}`, "DELETE");
    if (response.ok) revalidateProductCatalog(id);
    return response;
});
