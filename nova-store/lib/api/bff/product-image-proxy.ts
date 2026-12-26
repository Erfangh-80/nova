import "server-only";

import { revalidateTag } from "next/cache";
import type { ApiRequestOptions } from "@/lib/api/client";
import { proxyAuthenticated } from "@/lib/api/bff/proxy";

/** Expire storefront cache entries affected by product metadata or image changes. */
const IMMEDIATE_EXPIRATION = { expire: 0 } as const;

export function revalidateProductCatalog(productId?: string, imageId?: string) {
    revalidateTag("catalog:products", IMMEDIATE_EXPIRATION);
    if (productId) revalidateTag(`catalog:product:${productId}`, IMMEDIATE_EXPIRATION);
    if (imageId) revalidateTag(`product-image:${imageId}`, IMMEDIATE_EXPIRATION);
}

/** Invalidate content entries independently from catalog metadata after product deletion. */
export function revalidateProductImages(imageIds: string[]) {
    for (const imageId of new Set(imageIds)) {
        revalidateTag(`product-image:${imageId}`, IMMEDIATE_EXPIRATION);
    }
}

export function revalidateAllProductImages() {
    revalidateTag("product-images", IMMEDIATE_EXPIRATION);
}

export function revalidateDeletedProduct(productId: string, imageIds: string[]) {
    revalidateProductCatalog(productId);
    revalidateProductImages(imageIds);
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
