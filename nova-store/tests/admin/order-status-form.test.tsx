// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query/client";

const api = vi.hoisted(() => ({ patch: vi.fn() }));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
import { OrderStatusForm } from "@/features/admin/components/order-status-form";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root | undefined;
let host: HTMLDivElement | undefined;
const orderId = "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e";

async function mountForm() {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={createQueryClient()}><OrderStatusForm /></QueryClientProvider>));
}
async function fillOrderId(value: string) {
    const input = host!.querySelector<HTMLInputElement>("#admin-order-id")!;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
        setter.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
    });
}
async function submit() {
    await act(async () => {
        host!.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

beforeEach(() => api.patch.mockReset());
afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
});

describe("admin order status form", () => {
    it("shows field-level validation and does not call the API for missing/invalid required input", async () => {
        api.patch.mockResolvedValue({ data: { data: { orderNumber: "NOVA-1", status: "CONFIRMED" } } });
        await mountForm();
        await submit();
        expect(host!.textContent).toContain("شناسه سفارش باید UUID معتبر باشد.");
        expect(api.patch).not.toHaveBeenCalled();
        await fillOrderId("invalid");
        await submit();
        expect(host!.textContent).toContain("شناسه سفارش باید UUID معتبر باشد.");
        expect(api.patch).not.toHaveBeenCalled();
    });

    it("submits once, disables while pending, and reports success", async () => {
        let resolveRequest!: (value: unknown) => void;
        api.patch.mockReturnValue(new Promise(resolve => { resolveRequest = resolve; }));
        await mountForm();
        await fillOrderId(orderId);
        await submit();
        const button = host!.querySelector<HTMLButtonElement>('button[type="submit"]')!;
        expect(button.disabled).toBe(true);
        expect(button.textContent).toContain("در حال ثبت");
        await submit();
        expect(api.patch).toHaveBeenCalledTimes(1);
        await act(async () => resolveRequest({ data: { data: { orderNumber: "NOVA-1", status: "CONFIRMED" } } }));
        expect(host!.textContent).toContain("سفارش NOVA-1 به CONFIRMED تغییر کرد.");
    });

});
