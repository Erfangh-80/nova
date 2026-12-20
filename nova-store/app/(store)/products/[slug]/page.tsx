import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductDetail } from "@/features/products/components/product-detail";
import { getNovaApiClient } from "@/lib/api/server/client";
import { ApiError } from "@/lib/api/errors";
import type { ApiSchemas } from "@/lib/api/types";

export const metadata: Metadata = {
    title: "جزئیات محصول | NOVA",
};

type Props = {
    params: Promise<{ slug: string }>;
};

export default async function ProductPage({ params }: Props) {
    const { slug } = await params;

    // Keep the existing /products/[slug] route shape, but use the backend's
    // supported product ID lookup. Product links pass the actual ID here.
    let product: ApiSchemas["Product"];
    try {
        const response = await getNovaApiClient().get<ApiSchemas["ProductResponse"]>(
            `/products/${encodeURIComponent(slug)}`,
            { cache: "no-store" },
        );
        product = response.data.data;
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            notFound();
        }

        return (
            <main className="min-h-[50vh] px-4 py-16 text-center">
                <h1 className="text-xl font-bold">دریافت اطلاعات محصول ممکن نیست</h1>
                <p className="mt-3 text-sm text-muted-foreground">
                    لطفاً کمی بعد دوباره تلاش کنید.
                </p>
            </main>
        );
    }

    return <ProductDetail product={product} />;
}
