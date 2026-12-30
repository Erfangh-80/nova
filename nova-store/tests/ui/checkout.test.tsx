// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query/client";
import type { ApiSchemas } from "@/lib/api/types";

const api = vi.hoisted(() => ({
    get: vi.fn<(path: string) => Promise<unknown>>(),
    post: vi.fn<(path: string, options: unknown) => Promise<unknown>>(),
}));
const navigation = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));

import { CartView } from "@/features/cart/components/cart-view";
import { OrderConfirmationView } from "@/features/cart/components/order-confirmation-view";

type Address = ApiSchemas["Address"];
type Cart = ApiSchemas["Cart"];
type Order = ApiSchemas["Order"];

const customerId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const addressId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const productId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const orderId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

const address: Address = {
    id: addressId,
    userId: customerId,
    title: "خانه",
    receiverName: "مشتری واقعی",
    receiverPhone: "09123456789",
    province: "تهران",
    city: "تهران",
    address: "خیابان ثبت‌شده، پلاک ۱۲",
    postalCode: "1234567890",
    unit: "۳",
    plaque: "۱۲",
    latitude: null,
    longitude: null,
    isDefault: true,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
};

const cart: Cart = {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
    items: [{
        id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
        productId,
        quantity: 2,
        unitPrice: "125000.00",
        lineTotal: "250000.00",
        product: { id: productId, name: "محصول واقعی سبد", slug: "real-product", price: "125000", stock: 8, images: [] },
    }],
    totalQuantity: 2,
    totalPrice: "250000.00",
};

const order: Order = {
    id: orderId,
    orderNumber: "NOVA-REAL-ORDER-01",
    userId: customerId,
    status: "PENDING",
    subtotal: "250000.00",
    shippingCost: "0.00",
    total: "250000.00",
    address: { receiverName: address.receiverName, receiverPhone: address.receiverPhone, province: address.province, city: address.city, address: address.address, postalCode: address.postalCode, unit: address.unit, plaque: address.plaque },
    items: [{ id: "11111111-1111-4111-8111-111111111111", productId, productName: "محصول واقعی سبد", productSlug: "real-product", unitPrice: "125000.00", quantity: 2, lineTotal: "250000.00", images: [] }],
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
    cancelledAt: null,
};

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let host: HTMLDivElement | undefined;
let root: Root | undefined;

async function settle() {
    await act(async () => new Promise(resolve => setTimeout(resolve, 15)));
}

async function waitForText(text: string) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
        if (host?.textContent?.includes(text)) return;
        await settle();
    }
    expect(host?.textContent).toContain(text);
}

async function mount(view: React.ReactNode, expectedText = "ادامه به بازبینی") {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={createQueryClient()}>{view}</QueryClientProvider>));
    await waitForText(expectedText);
}

async function clickButton(label: string) {
    const button = [...(host?.querySelectorAll("button") ?? [])].find(item => item.textContent?.includes(label));
    expect(button).toBeDefined();
    await act(async () => {
        button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

function configureApi() {
    api.get.mockImplementation(async (path: string) => {
        if (path === "/cart") return { data: { data: cart } };
        if (path === "/users/me/addresses") return { data: { data: [address] } };
        if (path === "/orders") return { data: { data: [] } };
        if (path === `/orders/${orderId}`) return { data: { data: order } };
        throw new Error(`Unexpected test request: ${path}`);
    });
}

beforeEach(() => {
    api.get.mockReset();
    api.post.mockReset();
    navigation.push.mockReset();
    configureApi();
});

afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
});

describe("checkout", () => {
    it("selects an API-backed delivery address and reviews real cart items and totals before explicit submission", async () => {
        api.post.mockResolvedValue({ data: { data: order } });
        await mount(<CartView />);
        await waitForText("مشتری واقعی");
        expect(host?.textContent).toContain("مشتری واقعی");
        expect(host?.textContent).toContain("خیابان ثبت‌شده، پلاک ۱۲");
        expect(host?.textContent).toContain("ادامه به بازبینی");
        const progress = host?.querySelector('ol[aria-label="مراحل ثبت سفارش"]');
        expect(progress?.querySelectorAll("li")).toHaveLength(3);
        expect(progress?.innerHTML).toContain("border-dashed");
        expect(progress?.querySelector('[aria-current="step"]')?.textContent).toContain("نشانی تحویل");
        expect(host?.textContent).not.toContain("در حال ثبت سفارش");

        await clickButton("ادامه به بازبینی");
        expect(host?.textContent).toContain("محصول واقعی سبد");
        expect(host?.textContent).toContain("۲۵۰٬۰۰۰");
        expect(host?.textContent).toContain("نشانی تحویل");
        expect(host?.textContent).toContain("ادامه به ثبت نهایی");
        expect(host?.querySelector('ol[aria-label="مراحل ثبت سفارش"] [aria-current="step"]')?.textContent).toContain("بازبینی سفارش");
        expect(api.post).not.toHaveBeenCalled();

        await clickButton("ادامه به ثبت نهایی");
        expect(host?.textContent).toContain("این مرحله پرداخت آنلاین نیست");
        expect(host?.textContent).toContain("ثبت سفارش");
        expect(api.post).not.toHaveBeenCalled();
    });

    it("sends only one order request during duplicate clicks and navigates using the real created order id", async () => {
        let resolvePost: ((value: unknown) => void) | undefined;
        api.post.mockReturnValue(new Promise(resolve => { resolvePost = resolve; }));
        await mount(<CartView />);
        await clickButton("ادامه به بازبینی");
        await clickButton("ادامه به ثبت نهایی");
        await clickButton("ثبت سفارش");
        await clickButton("ثبت سفارش");
        expect(api.post).toHaveBeenCalledTimes(1);
        expect(api.post).toHaveBeenCalledWith("/orders", { body: { addressId } });
        expect(host?.textContent).toContain("در حال ثبت سفارش");

        await act(async () => {
            resolvePost?.({ data: { data: order } });
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(navigation.push).toHaveBeenCalledWith(`/checkout/confirmation/${orderId}`);
    });

    it("keeps the checkout retryable after a definite API failure and uses the returned order for confirmation", async () => {
        api.post.mockRejectedValueOnce(new Error("temporary API failure")).mockResolvedValueOnce({ data: { data: order } });
        await mount(<CartView />);
        await clickButton("ادامه به بازبینی");
        await clickButton("ادامه به ثبت نهایی");
        await clickButton("ثبت سفارش");
        await waitForText("وضعیت سبد دوباره بررسی شد");
        expect(host?.textContent).toContain("وضعیت سبد دوباره بررسی شد");
        expect(api.post).toHaveBeenCalledTimes(1);

        await clickButton("ثبت سفارش");
        expect(api.post).toHaveBeenCalledTimes(2);
        expect(navigation.push).toHaveBeenCalledWith(`/checkout/confirmation/${orderId}`);
    });

    it("shows the backend order number, current status, amount, and order/store links", async () => {
        await mount(<OrderConfirmationView orderId={orderId} />, "NOVA-REAL-ORDER-01");
        expect(host?.textContent).toContain("NOVA-REAL-ORDER-01");
        expect(host?.textContent).toContain("در انتظار بررسی");
        expect(host?.textContent).toContain("۲۵۰٬۰۰۰");
        expect(host?.querySelector(`a[href="/account/orders/${orderId}"]`)).not.toBeNull();
        expect(host?.querySelector('a[href="/"]')).not.toBeNull();
    });
});
