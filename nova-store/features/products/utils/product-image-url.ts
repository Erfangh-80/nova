import type { ApiSchemas } from "@/lib/api/types";

/** Route relative product image IDs through the same-origin media BFF. */
export function productImageSrc(image: Pick<ApiSchemas["ProductImage"], "id">): string {
    return `/api/media/products/${encodeURIComponent(image.id)}`;
}

export function primaryProductImage(images: ApiSchemas["ProductImage"][] | undefined) {
    if (!images?.length) return undefined;
    return images.find(image => image.isPrimary)
        ?? [...images].sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt))[0];
}
