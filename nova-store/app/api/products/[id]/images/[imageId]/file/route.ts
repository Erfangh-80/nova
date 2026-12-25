import { proxyProductImageMutation } from "@/lib/api/bff/product-image-proxy";
import { readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

type Context = { params: Promise<{ id: string; imageId: string }> };

export const PUT = withBffHandler(async (request, context: Context) => {
    const { id, imageId } = await context.params;
    return proxyProductImageMutation(
        request,
        id,
        `/products/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}/file`,
        "PUT",
        await readBody(request),
        imageId,
    );
});
