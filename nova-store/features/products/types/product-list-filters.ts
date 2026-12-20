import type { ApiComponents } from "@/lib/api/types";

export type ProductSort = ApiComponents["parameters"]["ProductSortParam"];

export interface ProductListFilters {
    search?: string;
    categoryId?: string;
    sort: ProductSort;
    page: number;
}

export type ProductFilterChanges = {
    search?: string | null;
    categoryId?: string | null;
    sort?: ProductSort;
    page?: number;
};
