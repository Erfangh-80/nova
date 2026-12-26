import { proxyAuthenticated, proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { revalidateProductCatalog } from "@/lib/api/bff/product-image-proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const GET = withBffHandler(async request => proxyPublic(request, `/products${new URL(request.url).search}`, "GET"));

export const POST = withBffHandler(async request => {
    const response = await proxyAuthenticated(request, "/products", "POST", await readBody(request));
    if (!response.ok) return response;

    let payload: unknown;
    try {
        payload = await response.clone().json();
    } catch {
        revalidateProductCatalog();
        return response;
    }
    if (typeof payload !== "object" || payload === null || !("data" in payload)) {
        revalidateProductCatalog();
        return response;
    }

    const product = payload.data;
    if (typeof product !== "object" || product === null) {
        revalidateProductCatalog();
        return response;
    }

    const record = product as Record<string, unknown>;
    if (record.status === "DRAFT" || record.isActive === false) return response;
    if (record.status === "PUBLISHED" && record.isActive === true && typeof record.id === "string") {
        revalidateProductCatalog(record.id);
        return response;
    }

    revalidateProductCatalog();
    return response;
});
