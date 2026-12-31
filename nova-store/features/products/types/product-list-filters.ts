import type { ApiComponents } from "@/lib/api/types";

export type ProductSort = ApiComponents["parameters"]["ProductSortParam"];

export interface ProductListFilters {
    search?: string;
    categoryIds: string[];
    minPrice?: string;
    maxPrice?: string;
    sort: ProductSort;
    page: number;
}

export type ProductPriceBounds = {
    min: string;
    max: string;
};

export type ProductFilterChanges = {
    search?: string | null;
    categoryIds?: string[] | null;
    minPrice?: string | null;
    maxPrice?: string | null;
    sort?: ProductSort;
    page?: number;
};
