import { proxyPublic } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

type Context = { params: Promise<{ slug: string }> };

export const GET = withBffHandler(async (request, context: Context) => {
    const { slug } = await context.params;
    return proxyPublic(request, `/products/slug/${encodeURIComponent(slug)}`, "GET");
});
