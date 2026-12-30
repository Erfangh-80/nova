import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiSchemas } from "@/lib/api/types";

const hooks = vi.hoisted(() => ({
    useQuery: vi.fn(),
    useMutation: vi.fn(),
    useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn() })),
}));

vi.mock("@tanstack/react-query", () => ({
    useQuery: hooks.useQuery,
    useMutation: hooks.useMutation,
    useQueryClient: hooks.useQueryClient,
}));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => ({ get: vi.fn(), patch: vi.fn() }) }));

import { OrdersView } from "@/features/account/components/orders/orders-view";
import { OrderDetailView } from "@/features/account/components/orders/order-detail-view";
import { AdminOrdersView } from "@/features/admin/components/admin-orders-view";

type Order = ApiSchemas["Order"];

function makeOrder(index: number, status: ApiSchemas["OrderStatus"]): Order {
    const uuid = (digit: string) => `${digit.repeat(8)}-${digit.repeat(4)}-4${digit.repeat(3)}-8${digit.repeat(3)}-${digit.repeat(12)}`;
    return {
        id: uuid(String(index)),
        orderNumber: `NOVA-202612${String(index).padStart(2, "0")}-ABCDEF${String(index).padStart(2, "0")}`,
        userId: uuid("a"),
        status,
        subtotal: "125000.00",
        shippingCost: "0.00",
        total: "125000.00",
        address: { receiverName: "گیرنده ثبت‌شده", receiverPhone: "09123456789", province: "تهران", city: "تهران", address: "نشانی واقعی سفارش", postalCode: "1234567890", unit: null, plaque: "۱۲" },
        items: [{ id: uuid(String(index + 1)), productId: uuid("b"), productName: "محصول سفارش ثبت‌شده", productSlug: "saved-product", unitPrice: "125000.00", quantity: index, lineTotal: `${125000 * index}.00`, images: [] }],
        createdAt: `2026-12-0${index}T10:30:00.000Z`,
        updatedAt: `2026-12-0${index}T10:30:00.000Z`,
        cancelledAt: status === "CANCELLED" ? `2026-12-0${index}T11:00:00.000Z` : null,
    };
}

const orderStatus = (status: ApiSchemas["OrderStatus"]) => makeOrder(1, status);

function adminOrder(order: Order): ApiSchemas["AdminOrder"] {
    return { order, customer: { id: order.userId, email: "customer@example.test", firstName: "نام واقعی", lastName: "مشتری", phone: "09123456789" } };
}

function adminList(items: ApiSchemas["AdminOrder"][]): ApiSchemas["AdminOrderListResponse"] {
    return { data: items, meta: { page: 1, limit: 20, total: items.length, totalPages: items.length ? 1 : 0 } };
}

describe("customer orders and admin order discovery presentation", () => {
    beforeEach(() => {
        hooks.useQuery.mockReset();
        hooks.useMutation.mockReset();
        hooks.useQueryClient.mockReturnValue({ invalidateQueries: vi.fn() });
        hooks.useMutation.mockReturnValue({ mutate: vi.fn(), isPending: false, isError: false, isSuccess: false });
    });

    it("renders an API-backed empty customer order state", () => {
        hooks.useQuery.mockReturnValue({ isPending: false, isError: false, data: [] });
        const markup = renderToStaticMarkup(<OrdersView />);
        expect(markup).toContain("هنوز سفارشی ندارید");
        expect(markup).not.toContain("<table");
    });

    it("renders a single order in the desktop table and mobile row with a readable status", () => {
        hooks.useQuery.mockReturnValue({ isPending: false, isError: false, data: [makeOrder(1, "PENDING")] });
        const markup = renderToStaticMarkup(<OrdersView />);
        expect(markup).toContain("<table");
        expect(markup).toContain("شماره سفارش");
        expect(markup).toContain("تاریخ ثبت");
        expect(markup).toContain("تعداد کالا");
        expect(markup).toContain("مبلغ کل");
        expect(markup).toContain("در انتظار بررسی");
        expect(markup).toContain("NOVA-20261201-ABCDEF01");
        expect(markup).toContain("md:hidden");
        expect(markup).toContain("تومان");
        expect(markup).toContain('title="مشاهده" aria-label="مشاهده"');
        expect(markup).not.toContain(">مشاهده</a>");
    });

    it("renders multiple orders with distinct actual status labels and item counts", () => {
        hooks.useQuery.mockReturnValue({ isPending: false, isError: false, data: [makeOrder(1, "DELIVERED"), makeOrder(2, "CANCELLED")] });
        const markup = renderToStaticMarkup(<OrdersView />);
        expect(markup).toContain("تحویل شده");
        expect(markup).toContain("لغو شده");
        expect(markup).toContain("۲ سفارش");
        expect(markup).toContain("NOVA-20261202-ABCDEF02");
    });

    it("renders a full pending order detail with actual supported progress and delivery data", () => {
        hooks.useQuery.mockReturnValue({ isPending: false, isError: false, data: orderStatus("PENDING") });
        const markup = renderToStaticMarkup(<OrderDetailView orderId="order-id" />);
        expect(markup).toContain("شماره سفارش");
        expect(markup).toContain("پیشرفت وضعیت جاری سفارش");
        expect(markup).toContain("محصولات سفارش");
        expect(markup).toContain("اطلاعات تحویل");
        expect(markup).toContain("خلاصهٔ مبلغ");
        expect(markup).toContain("لغو سفارش");
        expect(markup).toContain("نشانی واقعی سفارش");
    });

    it("does not offer cancellation after delivery and does not fabricate cancelled progress history", () => {
        hooks.useQuery.mockReturnValueOnce({ isPending: false, isError: false, data: orderStatus("DELIVERED") });
        const delivered = renderToStaticMarkup(<OrderDetailView orderId="delivered" />);
        expect(delivered).not.toContain("لغو سفارش</button>");
        expect(delivered).toContain("پیشرفت وضعیت جاری سفارش");

        hooks.useQuery.mockReturnValueOnce({ isPending: false, isError: false, data: orderStatus("CANCELLED") });
        const cancelled = renderToStaticMarkup(<OrderDetailView orderId="cancelled" />);
        expect(cancelled).toContain("جزئیات مراحل قبلی در سامانه ثبت نمی‌شود");
        expect(cancelled).not.toContain("aria-label=\"پیشرفت وضعیت جاری سفارش\"");
    });

    it("exposes admin search, status filtering, pagination, customer data, and valid next actions from API results", () => {
        hooks.useQuery.mockReturnValueOnce({ isPending: false, isError: false, data: adminList([adminOrder(makeOrder(1, "PENDING"))]) });
        hooks.useQuery.mockReturnValueOnce({ isPending: true, isError: false, data: undefined });
        const markup = renderToStaticMarkup(<AdminOrdersView />);
        expect(markup).toContain("جست‌وجوی شماره سفارش یا مشتری");
        expect(markup).toContain("فیلتر وضعیت سفارش");
        expect(markup).toContain("صفحه‌بندی سفارش‌های مدیریت");
        expect(markup).toContain("نام واقعی مشتری");
        expect(markup).toContain("در انتظار بررسی");
        expect(markup).toContain("مرحله بعد");
        expect(markup).toContain("جزئیات");
    });
});
