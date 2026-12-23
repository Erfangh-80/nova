import type { ProductRepository } from "../ports/product.repository.js";

export function deleteProduct(repository: ProductRepository) {
    return (id: string) => repository.delete(id);
}
