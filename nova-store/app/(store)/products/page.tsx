import type { Metadata } from "next";

import { ProductsView } from "@/features/products/components/products-view";
import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import { getNovaApiClient } from "@/lib/api/server/client";
import type { ApiSchemas } from "@/lib/api/types";
import { parseProductSort } from "@/features/products/utils/product-list-query";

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

function parseCategoryId(value: string | undefined): string | undefined {
    return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
        ? value
        : undefined;
}

export default async function ProductsPage({ searchParams }: Props) {
    const params = await searchParams;
    const search = parseSearch(firstValue(params.search));
    const categoryId = parseCategoryId(firstValue(params.categoryId));
    const filters: ProductListFilters = {
        ...(search ? { search } : {}),
        ...(categoryId ? { categoryId } : {}),
        sort: parseProductSort(firstValue(params.sort)),
        page: parsePage(firstValue(params.page)),
    };

    const api = getNovaApiClient();
    const [productsResult, categoriesResult] = await Promise.allSettled([
        api.get<ApiSchemas["ProductListResponse"]>("/products", {
            query: {
                page: filters.page,
                limit: 20,
                sort: filters.sort,
                ...(filters.search ? { search: filters.search } : {}),
                ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
            },
            next: { revalidate: 60 },
        }),
        api.get<ApiSchemas["CategoryListResponse"]>("/categories", {
            query: { page: 1, limit: 100, sort: "name_asc" },
            next: { revalidate: 300 },
        }),
    ]);

    return (
        <ProductsView
            products={productsResult.status === "fulfilled" ? productsResult.value.data.data : []}
            meta={productsResult.status === "fulfilled" ? productsResult.value.data.meta : undefined}
            categories={categoriesResult.status === "fulfilled" ? categoriesResult.value.data.data : []}
            categoryError={categoriesResult.status === "rejected"}
            filters={filters}
            error={productsResult.status === "rejected"}
        />
    );
}
