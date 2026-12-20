import type {
    ProductListFilters,
    ProductFilterChanges,
    ProductSort,
} from "@/features/products/types/product-list-filters";

const PRODUCT_SORTS: readonly ProductSort[] = [
    "newest",
    "price_asc",
    "price_desc",
];

export function parseProductSort(value: unknown): ProductSort {
    return typeof value === "string" && PRODUCT_SORTS.includes(value as ProductSort)
        ? (value as ProductSort)
        : "newest";
}

export function buildProductListHref(
    filters: ProductListFilters,
    changes: ProductFilterChanges = {},
): string {
    const search = Object.hasOwn(changes, "search")
        ? changes.search
        : filters.search;
    const categoryId = Object.hasOwn(changes, "categoryId")
        ? changes.categoryId
        : filters.categoryId;
    const sort = changes.sort ?? filters.sort;
    const page = changes.page ?? filters.page;
    const query = new URLSearchParams();

    if (search?.trim()) query.set("search", search.trim());
    if (categoryId) query.set("categoryId", categoryId);
    if (sort !== "newest") query.set("sort", sort);
    if (page > 1) query.set("page", String(page));

    const queryString = query.toString();
    return queryString ? `/products?${queryString}` : "/products";
}
