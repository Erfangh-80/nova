import { proxyProductImageMutation } from "@/lib/api/bff/product-image-proxy";
import { readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withBffHandler(async (request, context: Context) => {
    const { id } = await context.params;
    return proxyProductImageMutation(
        request,
        id,
        `/products/${encodeURIComponent(id)}/images/order`,
        "PATCH",
        await readBody(request),
    );
});
