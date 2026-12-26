import { withBffHandler } from "@/lib/api/bff/handler";
import { getNovaApiUrl } from "@/lib/config/server-env";

type Context = { params: Promise<{ imageId: string }> };
const imageIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const forwardedHeaders = [
    "content-type",
    "content-length",
    "cache-control",
    "etag",
    "last-modified",
    "content-disposition",
] as const;

export const GET = withBffHandler(async (_request, context: Context) => {
    const { imageId } = await context.params;
    if (!imageIdPattern.test(imageId)) {
        return Response.json({ error: { code: "INVALID_PARAMETER" } }, { status: 400 });
    }

    const upstream = await fetch(
        `${getNovaApiUrl()}/media/products/${encodeURIComponent(imageId)}`,
        {
            headers: { Accept: "image/webp" },
            next: { revalidate: 300, tags: ["product-images", `product-image:${imageId}`] },
        },
    );
    const headers = new Headers();
    for (const name of forwardedHeaders) {
        const value = upstream.headers.get(name);
        if (value) headers.set(name, value);
    }
    headers.set("X-Content-Type-Options", "nosniff");

    if (!upstream.ok) {
        headers.set("Cache-Control", "no-store");
        return new Response(await upstream.arrayBuffer(), {
            status: upstream.status,
            headers,
        });
    }

    if (!headers.has("content-type") || !headers.get("content-type")?.startsWith("image/")) {
        return Response.json({ error: { code: "INVALID_MEDIA_RESPONSE" } }, { status: 502 });
    }

    if (!headers.has("cache-control")) {
        headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    }
    return new Response(await upstream.arrayBuffer(), { status: 200, headers });
});
