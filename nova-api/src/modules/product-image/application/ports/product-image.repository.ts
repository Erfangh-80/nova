import type { ProductImage } from "../../domain/entities/product-image.entity.js";

export interface AddProductImageData {
    productId: string;
    storageKey: string;
    altText?: string | null;
    sortOrder?: number;
    isPrimary?: boolean;
    width: number;
    height: number;
    mimeType?: "image/webp";
    uploadRequestId: string;
}

export interface UpdateProductImageData {
    altText?: string | null;
    sortOrder?: number;
}

export type AddProductImageResult =
    | { success: true; image: ProductImage; duplicate: boolean }
    | { success: false; reason: "PRODUCT_NOT_FOUND" };
export type UpdateProductImageResult =
    | { success: true; image: ProductImage }
    | { success: false; reason: "IMAGE_NOT_FOUND" };
export type SetPrimaryProductImageResult = UpdateProductImageResult;
export type DeleteProductImageResult =
    | { success: true; storageKey: string }
    | { success: false; reason: "IMAGE_NOT_FOUND" };
export type ReplaceProductImageResult =
    | { success: true; image: ProductImage; previousStorageKey?: string; duplicate: boolean }
    | { success: false; reason: "IMAGE_NOT_FOUND" | "IDEMPOTENCY_CONFLICT" };
export type ReorderProductImagesResult =
    | { success: true; images: ProductImage[] }
    | { success: false; reason: "PRODUCT_NOT_FOUND" | "INVALID_IMAGE_SET" };

export interface ProductImageRepository {
    add(data: AddProductImageData): Promise<AddProductImageResult>;
    findById(productId: string, imageId: string): Promise<ProductImage | null>;
    findStorageKeyById(imageId: string): Promise<string | null>;
    listByProductId(productId: string): Promise<ProductImage[]>;
    update(productId: string, imageId: string, data: UpdateProductImageData): Promise<UpdateProductImageResult>;
    replace(productId: string, imageId: string, data: AddProductImageData): Promise<ReplaceProductImageResult>;
    setPrimary(productId: string, imageId: string): Promise<SetPrimaryProductImageResult>;
    reorder(productId: string, imageIds: string[]): Promise<ReorderProductImagesResult>;
    delete(productId: string, imageId: string): Promise<DeleteProductImageResult>;
}
