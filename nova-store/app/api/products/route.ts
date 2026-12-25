import { proxyAuthenticated, proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { revalidateProductCatalog } from "@/lib/api/bff/product-image-proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const GET = withBffHandler(async request => proxyPublic(request, `/products${new URL(request.url).search}`, "GET"));
export const POST = withBffHandler(async request => {
    const response = await proxyAuthenticated(request, "/products", "POST", await readBody(request));
    if (response.ok) {
        let productId: string | undefined;
        try {
            const payload = await response.clone().json() as { data?: { data?: { id?: unknown }; id?: unknown } };
            const id = payload.data?.data?.id ?? payload.data?.id;
            if (typeof id === "string") productId = id;
        } catch {
            // Cache invalidation still applies to the public product collection when the response has no JSON body.
        }
        revalidateProductCatalog(productId);
    }
    return response;
});
