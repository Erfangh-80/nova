import { proxyProductImageMutation } from "@/lib/api/bff/product-image-proxy";
import { proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

type Context = { params: Promise<{ id: string; imageId: string }> };

export const GET = withBffHandler(async (request, context: Context) => {
    const { id, imageId } = await context.params;
    return proxyPublic(
        request,
        `/products/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
        "GET",
    );
});

export const PATCH = withBffHandler(async (request, context: Context) => {
    const { id, imageId } = await context.params;
    return proxyProductImageMutation(
        request,
        id,
        `/products/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
        "PATCH",
        await readBody(request),
    );
});

export const DELETE = withBffHandler(async (request, context: Context) => {
    const { id, imageId } = await context.params;
    return proxyProductImageMutation(
        request,
        id,
        `/products/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
        "DELETE",
        undefined,
        imageId,
    );
});
