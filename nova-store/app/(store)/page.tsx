import { CategoryStrip } from "@/features/home/components/category-strip";
import { HeroSection } from "@/features/home/components/hero-section";
import { ProductSlider } from "@/features/products/components/product-slider";
import { PromoBanners } from "@/features/home/components/promo-banner";
import { parseProductSort } from "@/features/products/utils/product-list-query";
import { getNovaApiClient } from "@/lib/api/server/client";
import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];
type Product = ApiSchemas["Product"];
type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
    searchParams?: Promise<SearchParams>;
};

function firstValue(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({ searchParams }: Props = {}) {
    const params = searchParams ? await searchParams : {};
    const sort = parseProductSort(firstValue(params.homeSort));
    const api = getNovaApiClient();
    const [categoriesResult, productsResult] = await Promise.allSettled([
        api.get<ApiSchemas["CategoryListResponse"]>("/categories", {
            query: { page: 1, limit: 100, sort: "newest" },
            next: { revalidate: 60 },
        }),
        api.get<ApiSchemas["ProductListResponse"]>("/products", {
            query: { page: 1, limit: 8, sort },
            next: { revalidate: 60 },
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
        <div className="storefront-blue mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-6 lg:px-8">
            <HeroSection />
            <CategoryStrip
                categories={categories}
                hasError={categoriesResult.status === "rejected"}
            />
            <ProductSlider
                products={products}
                categories={categories}
                hasError={productsResult.status === "rejected"}
                sort={sort}
                showSortOptions
                seeAllHref={`/products?sort=${sort}`}
            />
            <PromoBanners />
        </div>
    );
}
