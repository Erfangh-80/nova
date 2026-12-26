"use client";

import { useMemo, useState } from "react";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductImageView } from "./product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";

type Product = ApiSchemas["Product"];

export function ProductImageGallery({ product }: { product: Pick<Product, "id" | "name" | "images"> }) {
    const images = useMemo(() => [...product.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder), [product.images]);
    const initial = primaryProductImage(images);
    const [selectedId, setSelectedId] = useState(initial?.id);
    const selected = images.find(image => image.id === selectedId) ?? initial;


    return <div className="space-y-3">
        <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/70 bg-white/65 dark:border-slate-700 dark:bg-slate-900/50 sm:rounded-[1.35rem]">
            <ProductImageView image={selected} productName={product.name} sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        {images.length > 1 ? <div role="group" aria-label="انتخاب تصویر محصول" className="flex gap-2 overflow-x-auto pb-1">
            {images.map((image, index) => <button key={image.id} type="button" onClick={() => setSelectedId(image.id)} aria-label={`نمایش تصویر ${image.altText?.trim() || index + 1}`} aria-pressed={selected?.id === image.id} className={`relative size-16 shrink-0 overflow-hidden rounded-xl border bg-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-20 ${selected?.id === image.id ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-primary/50"}`}>
                <ProductImageView image={image} productName={product.name} sizes="80px" />
            </button>)}
        </div> : null}
        {images.length > 1 ? <p className="sr-only" aria-live="polite">{selected?.altText || product.name}</p> : null}
    </div>;
}
