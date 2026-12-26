import { proxyProductImageMutation } from "@/lib/api/bff/product-image-proxy";
import { proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

type Context = { params: Promise<{ id: string }> };

export const GET = withBffHandler(async (request, context: Context) => {
    const { id } = await context.params;
    return proxyPublic(request, `/products/${encodeURIComponent(id)}/images`, "GET");
});

export const POST = withBffHandler(async (request, context: Context) => {
    const { id } = await context.params;
    return proxyProductImageMutation(
        request,
        id,
        `/products/${encodeURIComponent(id)}/images`,
        "POST",
        await readBody(request),
    );
});
