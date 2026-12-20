import type { Metadata } from "next";

import { ProductsView, type ProductListFilters } from "@/features/products/components/products-view";
import type { ApiResponse } from "@/lib/api/client";
import { getNovaApiClient } from "@/lib/api/server/client";
import type { ApiSchemas } from "@/lib/api/types";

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

function parseSort(value: string | undefined): ProductListFilters["sort"] {
    if (value === "price_asc" || value === "price_desc") return value;
    return "newest";
}

export default async function ProductsPage({ searchParams }: Props) {
    const params = await searchParams;
    const search = firstValue(params.search)?.trim();
    const categoryId = firstValue(params.categoryId);
    const filters: ProductListFilters = {
        ...(search ? { search } : {}),
        ...(categoryId ? { categoryId } : {}),
        sort: parseSort(firstValue(params.sort)),
        page: parsePage(firstValue(params.page)),
    };

    let response: ApiResponse<ApiSchemas["ProductListResponse"]>;
    try {
        response = await getNovaApiClient().get<ApiSchemas["ProductListResponse"]>(
            "/products",
            {
                query: {
                    page: filters.page,
                    limit: 20,
                    sort: filters.sort,
                    ...(filters.search ? { search: filters.search } : {}),
                    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
                },
                cache: "no-store",
            },
        );
    } catch {
        return <ProductsView products={[]} filters={filters} error />;
    }

    return (
        <ProductsView
            products={response.data.data}
            meta={response.data.meta}
            filters={filters}
        />
    );
}
