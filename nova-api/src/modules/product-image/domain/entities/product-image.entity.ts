export interface ProductImage {
    id: string;
    productId: string;
    url: string;
    mimeType: "image/webp";
    width: number;
    height: number;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
    createdAt: Date;
}

export function publicProductImageUrl(id: string): string {
    return `/media/products/${encodeURIComponent(id)}`;
}
