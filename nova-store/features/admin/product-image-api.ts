import { ApiError } from "@/lib/api/errors";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import type { ProductImageDraft } from "@/features/admin/components/product-image-manager";
import type { ProductFormValues } from "@/features/admin/schemas";

export function createProductBody(values: ProductFormValues, drafts: ProductImageDraft[]) {
    const product = {
        name: values.name,
        slug: values.slug,
        ...(values.description ? { description: values.description } : {}),
        price: values.price,
        stock: values.stock,
        categoryId: values.categoryId,
        status: values.status,
        isActive: values.isActive,
    };
    const images = drafts.filter((image): image is Extract<ProductImageDraft, { kind: "new" }> => !image.deleted && image.kind === "new");
    if (!images.length) return product;
    const body = new FormData();
    body.append("product", JSON.stringify(product));
    for (const image of images) body.append("images", image.file, image.file.name);
    body.append("altTexts", JSON.stringify(images.map(image => image.altText)));
    body.append("primaryIndex", String(Math.max(0, images.findIndex(image => image.isPrimary))));
    return body;
}

function imageUploadForm(image: ProductImageDraft, sortOrder: number) {
    const body = new FormData();
    const file = image.kind === "new" ? image.file : image.replacementFile;
    if (!file) throw new Error("No image file was selected.");
    body.append("file", file, file.name);
    body.append("altText", image.altText);
    body.append("sortOrder", String(sortOrder));
    body.append("isPrimary", String(image.isPrimary));
    return body;
}

function asServerImage(image: ApiSchemas["ProductImage"]): Extract<ProductImageDraft, { kind: "existing" }> {
    return {
        kind: "existing",
        key: image.id,
        id: image.id,
        url: image.url,
        altText: image.altText ?? "",
        originalAltText: image.altText ?? "",
        isPrimary: image.isPrimary,
        originalIsPrimary: image.isPrimary,
        deleted: false,
    };
}

/** Persist staged gallery edits using only the documented image lifecycle routes. */
export async function saveProductImageGallery(
    productId: string,
    drafts: ProductImageDraft[],
    onProgress: (drafts: ProductImageDraft[]) => void,
    onUploadingKey?: (key: string | undefined) => void,
    onUploadError?: (error: { key: string; message: string } | undefined) => void,
): Promise<ProductImageDraft[]> {
    const api = getBrowserApiClient();
    let current = drafts.map(image => ({ ...image }));
    const publish = () => onProgress(current.map(image => ({ ...image })));

    for (let index = 0; index < current.length; index += 1) {
        const image = current[index]!;
        if (image.deleted) continue;
        const path = `/products/${encodeURIComponent(productId)}/images`;
        if (image.kind === "new") {
            onUploadError?.(undefined);
            onUploadingKey?.(image.key);
            try {
                const response = await api.post<ApiSchemas["ProductImageResponse"]>(path, {
                    body: imageUploadForm(image, index),
                    headers: { "Idempotency-Key": image.uploadRequestId },
                });
                current[index] = {
                    ...asServerImage(response.data.data),
                    key: image.key,
                    isPrimary: image.isPrimary,
                    originalIsPrimary: false,
                };
                publish();
            } catch (error) {
                onUploadError?.({ key: image.key, message: error instanceof Error ? error.message : "بارگذاری تصویر ناموفق بود." });
                throw error;
            } finally {
                onUploadingKey?.(undefined);
            }
            continue;
        }
        if (image.replacementFile) {
            onUploadError?.(undefined);
            onUploadingKey?.(image.key);
            try {
                const requestId = image.replacementRequestId ?? crypto.randomUUID();
                const response = await api.put<ApiSchemas["ProductImageResponse"]>(
                    `${path}/${encodeURIComponent(image.id)}/file`,
                    {
                        body: imageUploadForm(image, index),
                        headers: { "Idempotency-Key": requestId },
                    },
                );
                const updated = asServerImage(response.data.data);
                current[index] = {
                    ...updated,
                    key: image.key,
                    altText: image.altText,
                    originalAltText: image.originalAltText,
                    isPrimary: image.isPrimary,
                    originalIsPrimary: image.originalIsPrimary,
                };
                publish();
            } catch (error) {
                onUploadError?.({ key: image.key, message: error instanceof Error ? error.message : "بارگذاری تصویر جایگزین ناموفق بود." });
                throw error;
            } finally {
                onUploadingKey?.(undefined);
            }
        }
    }

    for (let index = 0; index < current.length; index += 1) {
        const image = current[index]!;
        if (image.kind !== "existing" || image.deleted || image.altText === image.originalAltText) continue;
        const response = await api.patch<ApiSchemas["ProductImageResponse"]>(
            `/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(image.id)}`,
            { body: { altText: image.altText } },
        );
        current[index] = { ...asServerImage(response.data.data), key: image.key };
        publish();
    }

    for (let index = current.length - 1; index >= 0; index -= 1) {
        const image = current[index]!;
        if (image.kind !== "existing" || !image.deleted) continue;
        try {
            await api.delete(`/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(image.id)}`);
        } catch (error) {
            // Delete is an idempotent desired state: a retry after a lost response returns IMAGE_NOT_FOUND.
            if (!(error instanceof ApiError && error.status === 404 && error.code === "IMAGE_NOT_FOUND")) throw error;
        }
        current.splice(index, 1);
        publish();
    }

    const active = current.filter(image => !image.deleted);
    const imageIds = active.map(image => image.kind === "existing" ? image.id : undefined);
    if (imageIds.some(id => !id)) throw new Error("An uploaded image was not assigned a server ID.");
    if (imageIds.length) {
        await api.patch<ApiSchemas["ProductImageListResponse"]>(
            `/products/${encodeURIComponent(productId)}/images/order`,
            { body: { imageIds } },
        );
    }

    const selectedPrimary = active.find(image => image.isPrimary);
    if (selectedPrimary?.kind === "existing") {
        const previousPrimary = active.find(image => image.kind === "existing" && image.originalIsPrimary);
        if (previousPrimary?.kind !== "existing" || previousPrimary.id !== selectedPrimary.id) {
            const response = await api.patch<ApiSchemas["ProductImageResponse"]>(
                `/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(selectedPrimary.id)}/primary`,
            );
            const index = current.findIndex(image => image.kind === "existing" && image.id === selectedPrimary.id);
            if (index >= 0) {
                current = current.map(image => image.kind === "existing"
                    ? { ...image, isPrimary: image.id === selectedPrimary.id, originalIsPrimary: image.id === selectedPrimary.id }
                    : image);
                current[index] = { ...asServerImage(response.data.data), key: current[index]!.key };
                publish();
            }
        }
    }

    current = current.filter(image => !image.deleted);
    publish();
    return current;
}
