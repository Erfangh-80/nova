import type { Metadata } from "next";

import { ProductsView } from "@/features/products/components/products-view";
import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import { getProductListing, getPublicCategories } from "@/lib/api/server/catalog";
import {
    parseProductPrice,
    parseProductSort,
    toIntegerToman,
} from "@/features/products/utils/product-list-query";

export const metadata: Metadata = {
    title: "همه محصولات",
    description: "مشاهده محصولات فروشگاه NOVA",
};

type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
    searchParams: Promise<SearchParams>;
};

function firstValue(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | undefined): number {
    const page = Number(value);
    return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

function parseSearch(value: string | undefined): string | undefined {
    const search = value?.trim();
    return search && search.length <= 100 ? search : undefined;
}

function parseCategoryIds(...values: Array<string | string[] | undefined>): string[] {
    const ids = values.flatMap((value) => value === undefined ? [] : Array.isArray(value) ? value : [value]);
    return [...new Set(ids.filter((value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)))];
}

export default async function ProductsPage({ searchParams }: Props) {
    const params = await searchParams;
    const search = parseSearch(firstValue(params.search));
    const categoryIds = parseCategoryIds(params.categoryIds, params.categoryId);
    const minPriceInput = parseProductPrice(firstValue(params.minPrice));
    const maxPriceInput = parseProductPrice(firstValue(params.maxPrice));
    let minPrice = minPriceInput ? toIntegerToman(minPriceInput) : undefined;
    let maxPrice = maxPriceInput ? toIntegerToman(maxPriceInput) : undefined;
    if (minPrice && maxPrice && BigInt(minPrice) > BigInt(maxPrice)) {
        minPrice = undefined;
        maxPrice = undefined;
    }
    const filters: ProductListFilters = {
        ...(search ? { search } : {}),
        categoryIds,
        ...(minPrice ? { minPrice } : {}),
        ...(maxPrice ? { maxPrice } : {}),
        sort: parseProductSort(firstValue(params.sort)),
        page: parsePage(firstValue(params.page)),
    };

    const [productsResult, categoriesResult] = await Promise.allSettled([
        getProductListing({
            page: filters.page,
            limit: 20,
            sort: filters.sort,
            includePriceBounds: true,
            ...(filters.search ? { search: filters.search } : {}),
            ...(filters.categoryIds.length ? { categoryIds: filters.categoryIds } : {}),
            ...(filters.minPrice !== undefined ? { minPrice: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { maxPrice: filters.maxPrice } : {}),
        }),
        getPublicCategories({ page: 1, limit: 100, sort: "name_asc" }),
    ]);

    return (
        <ProductsView
            products={productsResult.status === "fulfilled" ? productsResult.value.data : []}
            meta={productsResult.status === "fulfilled" ? productsResult.value.meta : undefined}
            categories={categoriesResult.status === "fulfilled" ? categoriesResult.value.data : []}
            categoryError={categoriesResult.status === "rejected"}
            filters={filters}
            priceBounds={productsResult.status === "fulfilled" && productsResult.value.priceBounds
                ? {
                    min: productsResult.value.priceBounds.minPrice,
                    max: productsResult.value.priceBounds.maxPrice,
                }
                : undefined}
            error={productsResult.status === "rejected"}
        />
    );
}
