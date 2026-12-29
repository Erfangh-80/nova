import type {
    Order,
    OrderStatus,
} from "../../domain/entities/order.entity.js";

export type AdminOrder = {
    order: Order;
    customer: {
        id: string;
        email: string;
        firstName: string | null;
        lastName: string | null;
        phone: string | null;
    };
};

export type AdminOrderListQuery = {
    page: number;
    limit: number;
    search?: string;
    status?: OrderStatus;
};

export type AdminOrderListResult = {
    items: AdminOrder[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export type CreateOrderResult =
    | {
        success: true;
        order: Order;
    }
    | {
        success: false;
        reason:
        | "ADDRESS_NOT_FOUND"
        | "CART_NOT_FOUND"
        | "CART_EMPTY"
        | "PRODUCT_NOT_AVAILABLE"
        | "INSUFFICIENT_STOCK";
    };

export type CancelOrderResult =
    | {
        success: true;
        order: Order;
    }
    | {
        success: false;
        reason:
        | "ORDER_NOT_FOUND"
        | "ORDER_CANNOT_BE_CANCELLED";
    };

export interface OrderRepository {
    create(
        userId: string,
        addressId: string,
    ): Promise<CreateOrderResult>;

    listByUserId(userId: string): Promise<Order[]>;

    findById(
        userId: string,
        orderId: string,
    ): Promise<Order | null>;

    listForAdmin(query: AdminOrderListQuery): Promise<AdminOrderListResult>;

    findByIdForAdmin(orderId: string): Promise<AdminOrder | null>;

    cancel(
        userId: string,
        orderId: string,
    ): Promise<CancelOrderResult>;

    updateStatus(
        orderId: string,
        status: OrderStatus,
    ): Promise<
        | { success: true; order: Order }
        | {
            success: false;
            reason: "ORDER_NOT_FOUND" | "INVALID_STATUS_TRANSITION";
        }
    >;
}
