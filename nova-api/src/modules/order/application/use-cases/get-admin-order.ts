import type { OrderRepository } from "../ports/order.repository.js";

export function createGetAdminOrder(repository: OrderRepository) {
    return (orderId: string) => repository.findByIdForAdmin(orderId);
}
