import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountDashboard } from "@/features/account/components/account-dashboard";
import { queryKeys } from "@/lib/query/keys";
import type { ApiSchemas } from "@/lib/api/types";

const order: ApiSchemas["Order"] = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    orderNumber: "NOVA-ORDER-REAL",
    userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    status: "PENDING",
    subtotal: "1250.00",
    shippingCost: "0.00",
    total: "1250.00",
    address: { receiverName: "Test User", receiverPhone: "09123456789", province: "تهران", city: "تهران", address: "نشانی ثبت‌شده", postalCode: "1234567890", unit: null, plaque: null },
    items: [],
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    cancelledAt: null,
};

const favorite: ApiSchemas["Favorite"] = {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    userId: order.userId,
    productId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    createdAt: "2026-12-02T10:00:00.000Z",
    product: {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        name: "محصول دلخواه API",
        slug: "api-product",
        description: null,
        price: "2500",
        stock: 2,
        status: "PUBLISHED",
        isActive: true,
        categoryId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        images: [],
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
    },
};

describe("customer account dashboard", () => {
    it("renders summaries and recent records from authenticated query data, not sample records", () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        client.setQueryData(queryKeys.auth.session(), { id: order.userId, email: "customer@example.test", createdAt: order.createdAt });
        client.setQueryData(queryKeys.account.orders(), [order]);
        client.setQueryData(queryKeys.favorites(), [favorite]);
        client.setQueryData(queryKeys.cart(), { id: null, items: [], totalQuantity: 3, totalPrice: "5000.00" });

        const markup = renderToStaticMarkup(<QueryClientProvider client={client}><AccountDashboard /></QueryClientProvider>);
        expect(markup).toContain("customer@example.test");
        expect(markup).toContain("NOVA-ORDER-REAL");
        expect(markup).toContain("محصول دلخواه API");
        expect(markup).toContain('href="/products/api-product"');
        expect(markup).not.toContain(`href="/products/${favorite.productId}"`);
        expect(markup).toContain("۳");
        expect(markup).not.toContain("محمد");
        expect(markup).not.toContain("ORD-2025");
        expect(markup).not.toContain("Galaxy A54");
    });
});
