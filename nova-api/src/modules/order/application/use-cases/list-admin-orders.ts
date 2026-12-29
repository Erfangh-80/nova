import type {
    AdminOrderListQuery,
    OrderRepository,
} from "../ports/order.repository.js";

export function createListAdminOrders(repository: OrderRepository) {
    return (query: AdminOrderListQuery) => repository.listForAdmin(query);
}
