import type {
    ProductListFilters,
    ProductFilterChanges,
    ProductSort,
    ProductPriceBounds,
} from "@/features/products/types/product-list-filters";

const PRODUCT_SORTS: readonly ProductSort[] = [
    "newest",
    "price_asc",
    "price_desc",
];
const PRICE_PATTERN = /^\d{1,12}(?:\.\d{1,2})?$/;
const MAX_INTEGER_TOMAN = BigInt("999999999999");

type PriceRounding = "floor" | "ceil" | "nearest";

export function parseProductSort(value: unknown): ProductSort {
    return typeof value === "string" && PRODUCT_SORTS.includes(value as ProductSort)
        ? (value as ProductSort)
        : "newest";
}

export function normalizePriceInput(value: string): string {
    return value
        .trim()
        .replace(/[۰-۹]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 1728))
        .replace(/[٠-٩]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 1584))
        .replace(/[٬,\s]/g, "")
        .replace(/٫/g, ".");
}

export function parseProductPrice(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    const normalized = normalizePriceInput(value);
    return PRICE_PATTERN.test(normalized) ? normalized : undefined;
}

/** Converts an API decimal price string to whole Toman without floating-point arithmetic. */
export function toIntegerToman(value: string, rounding: PriceRounding = "nearest"): string | undefined {
    const normalized = normalizePriceInput(value);
    if (!PRICE_PATTERN.test(normalized)) return undefined;
    const [wholeText = "0", fractionText = ""] = normalized.split(".");
    let whole = BigInt(wholeText);
    const fraction = BigInt((fractionText + "00").slice(0, 2));

    if (rounding === "ceil" && fraction > BigInt(0)) whole += BigInt(1);
    if (rounding === "nearest" && fraction >= BigInt(50)) whole += BigInt(1);
    if (whole > MAX_INTEGER_TOMAN) whole = MAX_INTEGER_TOMAN;
    return whole.toString();
}

export function formatIntegerToman(value: string): string {
    if (!/^\d+$/.test(value)) return "";
    return BigInt(value).toLocaleString("fa-IR");
}

export function getProductPriceBounds(prices: readonly string[]): ProductPriceBounds | undefined {
    const validPrices = prices.filter((price) => PRICE_PATTERN.test(price));
    if (validPrices.length === 0) return undefined;
    return validPrices.reduce<ProductPriceBounds>(
        (bounds, price) => ({
            min: compareProductPrices(price, bounds.min) < 0 ? price : bounds.min,
            max: compareProductPrices(price, bounds.max) > 0 ? price : bounds.max,
        }),
        { min: validPrices[0], max: validPrices[0] },
    );
}

export function compareProductPrices(first: string, second: string): number {
    const parts = (value: string) => {
        const [whole = "0", fraction = ""] = value.split(".");
        return [BigInt(whole), BigInt((fraction + "00").slice(0, 2))] as const;
    };
    const [firstWhole, firstFraction] = parts(first);
    const [secondWhole, secondFraction] = parts(second);
    if (firstWhole !== secondWhole) return firstWhole < secondWhole ? -1 : 1;
    return firstFraction < secondFraction ? -1 : firstFraction > secondFraction ? 1 : 0;
}

export function getActiveProductFilterCount(filters: ProductListFilters): number {
    return filters.categoryIds.length
        + Number(Boolean(filters.search))
        + Number(filters.minPrice !== undefined || filters.maxPrice !== undefined);
}

export function hasActiveProductFilters(filters: ProductListFilters): boolean {
    return getActiveProductFilterCount(filters) > 0;
}

export function buildProductListHref(
    filters: ProductListFilters,
    changes: ProductFilterChanges = {},
): string {
    const search = Object.hasOwn(changes, "search")
        ? changes.search
        : filters.search;
    const categoryIds = Object.hasOwn(changes, "categoryIds")
        ? changes.categoryIds ?? []
        : filters.categoryIds;
    const minPrice = Object.hasOwn(changes, "minPrice")
        ? changes.minPrice
        : filters.minPrice;
    const maxPrice = Object.hasOwn(changes, "maxPrice")
        ? changes.maxPrice
        : filters.maxPrice;
    const sort = changes.sort ?? filters.sort;
    const page = changes.page ?? filters.page;
    const query = new URLSearchParams();

    if (search?.trim()) query.set("search", search.trim());
    for (const categoryId of new Set(categoryIds)) {
        query.append("categoryIds", categoryId);
    }
    if (minPrice) query.set("minPrice", minPrice);
    if (maxPrice) query.set("maxPrice", maxPrice);
    if (sort !== "newest") query.set("sort", sort);
    if (page > 1) query.set("page", String(page));

    const queryString = query.toString();
    return queryString ? `/products?${queryString}` : "/products";
}
