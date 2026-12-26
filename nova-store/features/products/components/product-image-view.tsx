"use client";

import Image from "next/image";
import { useState } from "react";
import type { ApiSchemas } from "@/lib/api/types";
import { productImageSrc } from "@/features/products/utils/product-image-url";
import { ProductImageFallback } from "./product-image-fallback";

type ProductImage = ApiSchemas["ProductImage"];

export function ProductImageView({
    image,
    productName,
    className = "",
    sizes = "(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 33vw",
    fit = "contain",
}: {
    image?: ProductImage;
    productName: string;
    className?: string;
    sizes?: string;
    fit?: "contain" | "cover";
}) {
    const [failedId, setFailedId] = useState<string>();
    if (!image || failedId === image.id) {
        return <ProductImageFallback className={`size-full ${className}`} />;
    }
    return <Image
        src={productImageSrc(image)}
        alt={image.altText?.trim() || productName}
        fill
        sizes={sizes}
        unoptimized
        className={`object-${fit} ${className}`}
        onError={() => setFailedId(image.id)}
    />;
}
