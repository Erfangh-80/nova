import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getNovaApiClient } from "@/lib/api/server/client";
import type { ApiComponents, ApiSchemas } from "@/lib/api/types";
import type { ProductSort } from "@/features/products/types/product-list-filters";

export type PublicProductQuery = {
    page: number;
    limit: number;
    sort: ProductSort;
    search?: string;
    /** Legacy single-category parameter; listing filters should prefer categoryIds. */
    categoryId?: string;
    categoryIds?: string[];
    minPrice?: string;
    maxPrice?: string;
    includePriceBounds?: boolean;
};

export type PublicCategoryQuery = {
    page: number;
    limit: number;
    sort: ApiComponents["parameters"]["CategorySortParam"];
    parentId?: string | "null";
};

const catalogTags = {
    categories: "catalog:categories",
    products: "catalog:products",
};

export const PUBLIC_CATALOG_CACHE_POLICY = {
    categories: { staleSeconds: 300, revalidateSeconds: 1800, expireSeconds: 86400 },
    homepageProducts: { staleSeconds: 60, revalidateSeconds: 300, expireSeconds: 3600 },
    productListing: { staleSeconds: 60, revalidateSeconds: 120, expireSeconds: 3600 },
    productDetails: { staleSeconds: 30, revalidateSeconds: 90, expireSeconds: 1800 },
} as const;

/** Category lists are public, cached for 30 minutes, and tagged for future invalidation. */
export async function getPublicCategories(query: PublicCategoryQuery) {
    "use cache";
    cacheLife({
        stale: PUBLIC_CATALOG_CACHE_POLICY.categories.staleSeconds,
        revalidate: PUBLIC_CATALOG_CACHE_POLICY.categories.revalidateSeconds,
        expire: PUBLIC_CATALOG_CACHE_POLICY.categories.expireSeconds,
    });
    cacheTag(catalogTags.categories);

    const response = await getNovaApiClient().get<ApiSchemas["CategoryListResponse"]>(
        "/categories",
        { query },
    );
    return response.data;
}

/** Loads every public category page using the query-keyed category cache. */
export async function getAllPublicCategories() {
    const query = { page: 1, limit: 100, sort: "name_asc" as const };
    const firstPage = await getPublicCategories(query);
    const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.meta.totalPages - 1) }, (_, index) =>
            getPublicCategories({ ...query, page: index + 2 }),
        ),
    );
    return [firstPage, ...remainingPages].flatMap((page) => page.data);
}

/** Homepage collections use a five-minute lifetime and keep each query in a separate cache key. */
export async function getHomepageProducts(query: PublicProductQuery) {
    "use cache";
    cacheLife({
        stale: PUBLIC_CATALOG_CACHE_POLICY.homepageProducts.staleSeconds,
        revalidate: PUBLIC_CATALOG_CACHE_POLICY.homepageProducts.revalidateSeconds,
        expire: PUBLIC_CATALOG_CACHE_POLICY.homepageProducts.expireSeconds,
    });
    cacheTag(catalogTags.products);

    const response = await getNovaApiClient().get<ApiSchemas["ProductListResponse"]>(
        "/products",
        { query },
    );
    return response.data;
}

/** Search, filter, sort, and page values are serialized function arguments and therefore cache-key inputs. */
export async function getProductListing(query: PublicProductQuery) {
    "use cache";
    cacheLife({
        stale: PUBLIC_CATALOG_CACHE_POLICY.productListing.staleSeconds,
        revalidate: PUBLIC_CATALOG_CACHE_POLICY.productListing.revalidateSeconds,
        expire: PUBLIC_CATALOG_CACHE_POLICY.productListing.expireSeconds,
    });
    cacheTag(catalogTags.products);

    const response = await getNovaApiClient().get<ApiSchemas["ProductListResponse"]>(
        "/products",
        { query },
    );
    return response.data;
}

/** Category detail cache is keyed by category ID and shares the category-list revalidation period. */
export async function getPublicCategory(categoryId: string) {
    "use cache";
    cacheLife({
        stale: PUBLIC_CATALOG_CACHE_POLICY.categories.staleSeconds,
        revalidate: PUBLIC_CATALOG_CACHE_POLICY.categories.revalidateSeconds,
        expire: PUBLIC_CATALOG_CACHE_POLICY.categories.expireSeconds,
    });
    cacheTag(catalogTags.categories, `catalog:category:${categoryId}`);

    const response = await getNovaApiClient().get<ApiSchemas["CategoryResponse"]>(
        `/categories/${encodeURIComponent(categoryId)}`,
    );
    return response.data.data;
}

/** Product detail cache is keyed by slug; catalog mutations expire the shared product tag. */
export async function getPublicProductBySlug(slug: string) {
    "use cache";
    cacheLife({
        stale: PUBLIC_CATALOG_CACHE_POLICY.productDetails.staleSeconds,
        revalidate: PUBLIC_CATALOG_CACHE_POLICY.productDetails.revalidateSeconds,
        expire: PUBLIC_CATALOG_CACHE_POLICY.productDetails.expireSeconds,
    });
    cacheTag(catalogTags.products, `catalog:product-slug:${slug}`);

    const response = await getNovaApiClient().get<ApiSchemas["ProductResponse"]>(
        `/products/slug/${encodeURIComponent(slug)}`,
    );
    return response.data.data;
}

/** Retained for internal compatibility and legacy customer URLs; admin mutations remain ID-based. */
export async function getPublicProduct(productId: string) {
    "use cache";
    cacheLife({
        stale: PUBLIC_CATALOG_CACHE_POLICY.productDetails.staleSeconds,
        revalidate: PUBLIC_CATALOG_CACHE_POLICY.productDetails.revalidateSeconds,
        expire: PUBLIC_CATALOG_CACHE_POLICY.productDetails.expireSeconds,
    });
    cacheTag(catalogTags.products, `catalog:product:${productId}`);

    const response = await getNovaApiClient().get<ApiSchemas["ProductResponse"]>(
        `/products/${encodeURIComponent(productId)}`,
    );
    return response.data.data;
}

