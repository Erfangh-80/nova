import "server-only";

import { revalidateTag } from "next/cache";
import type { ApiRequestOptions } from "@/lib/api/client";
import { proxyAuthenticated } from "@/lib/api/bff/proxy";

/** Expire storefront cache entries affected by product metadata or image changes. */
export function revalidateProductCatalog(productId?: string, imageId?: string) {
    revalidateTag("catalog:products", "max");
    if (productId) revalidateTag(`catalog:product:${productId}`, "max");
    if (imageId) revalidateTag(`product-image:${imageId}`, "max");
}

/** Forward an authenticated image mutation, then expire the server-rendered product/media cache tags. */
export async function proxyProductImageMutation(
    request: Request,
    productId: string,
    path: string,
    method: NonNullable<ApiRequestOptions["method"]>,
    body?: unknown,
    imageId?: string,
): Promise<Response> {
    const response = await proxyAuthenticated(request, path, method, body);
    if (response.ok) revalidateProductCatalog(productId, imageId);
    return response;
}
