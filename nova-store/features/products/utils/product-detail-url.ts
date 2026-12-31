const PRODUCT_SLUG_PATTERN = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u;

/** Returns a canonical customer product URL only for a valid persisted slug. */
export function productDetailHref(slug: string | null | undefined): string | undefined {
    if (typeof slug !== "string") return undefined;
    const normalized = slug.trim();
    if (!PRODUCT_SLUG_PATTERN.test(normalized)) return undefined;
    return `/products/${encodeURIComponent(normalized)}`;
}
