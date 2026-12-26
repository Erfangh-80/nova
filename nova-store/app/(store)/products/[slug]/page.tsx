import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductDetail } from "@/features/products/components/product-detail";
import { getProductListing, getPublicCategory, getPublicProduct } from "@/lib/api/server/catalog";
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

    // Product cards use the product ID because the public API looks products up by ID.
    let product: ApiSchemas["Product"];
    try {
        product = await getPublicProduct(slug);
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

    const [categoryResult, relatedResult] = await Promise.allSettled([
        getPublicCategory(product.categoryId),
        getProductListing({
            page: 1,
            limit: 9,
            sort: "newest",
            categoryId: product.categoryId,
        }),
    ]);

    const category = categoryResult.status === "fulfilled"
        ? categoryResult.value
        : undefined;
    const relatedProducts = relatedResult.status === "fulfilled"
        ? relatedResult.value.data.filter((relatedProduct) => relatedProduct.id !== product.id)
        : [];

    return (
        <ProductDetail
            product={product}
            category={category}
            relatedProducts={relatedProducts}
            categoryError={categoryResult.status === "rejected"}
            relatedError={relatedResult.status === "rejected"}
        />
    );
}
