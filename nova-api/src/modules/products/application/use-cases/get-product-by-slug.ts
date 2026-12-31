import type { ProductRepository } from "../ports/product.repository.js";

export function getProductBySlug(repository: ProductRepository) {
    return async (slug: string) => {
        const product = await repository.findBySlug(slug);

        return product
            ? {
                success: true as const,
                product,
            }
            : {
                success: false as const,
                reason: "PRODUCT_NOT_FOUND" as const,
            };
    };
}
