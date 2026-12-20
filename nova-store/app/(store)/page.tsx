import { CategoryStrip } from "@/features/home/components/category-strip";
import { HeroSection } from "@/features/home/components/hero-section";
import { ProductSlider } from "@/features/home/components/product-slider";
import { PromoBanners } from "@/features/home/components/promo-banner";
import { getNovaApiClient } from "@/lib/api/server/client";
import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];
type Product = ApiSchemas["Product"];

export default async function HomePage() {
    const api = getNovaApiClient();
    const [categoriesResult, productsResult] = await Promise.allSettled([
        api.get<ApiSchemas["CategoryListResponse"]>("/categories", {
            query: { page: 1, limit: 100, sort: "newest" },
            cache: "no-store",
        }),
        api.get<ApiSchemas["ProductListResponse"]>("/products", {
            query: { page: 1, limit: 8, sort: "newest" },
            cache: "no-store",
        }),
    ]);

    const categories: Category[] =
        categoriesResult.status === "fulfilled"
            ? categoriesResult.value.data.data
            : [];
    const products: Product[] =
        productsResult.status === "fulfilled"
            ? productsResult.value.data.data
            : [];

    return (
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-6 lg:px-8">
            <HeroSection />
            <CategoryStrip
                categories={categories}
                hasError={categoriesResult.status === "rejected"}
            />
            <PromoBanners />
            <ProductSlider
                products={products}
                categories={categories}
                hasError={productsResult.status === "rejected"}
            />
        </div>
    );
}
