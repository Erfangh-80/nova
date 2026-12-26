import { proxyAuthenticated, proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { revalidateAllProductImages, revalidateDeletedProduct, revalidateProductCatalog } from "@/lib/api/bff/product-image-proxy";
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
    if (!response.ok) return response;

    let imageIds: string[] | undefined;
    try {
        const payload: unknown = await response.clone().json();
        if (typeof payload === "object" && payload !== null && "data" in payload) {
            const data = payload.data;
            if (typeof data === "object" && data !== null && "imageIds" in data && Array.isArray(data.imageIds) && data.imageIds.every((imageId: unknown) => typeof imageId === "string")) {
                imageIds = data.imageIds;
            }
        }
    } catch {
        imageIds = undefined;
    }

    if (imageIds === undefined) {
        revalidateAllProductImages();
        revalidateDeletedProduct(id, []);
    } else {
        revalidateDeletedProduct(id, imageIds);
    }
    return response;
});
