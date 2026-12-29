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
    patch: vi.fn<(path: string, options: unknown) => Promise<unknown>>(),
    delete: vi.fn<(path: string) => Promise<unknown>>(),
}));
vi.mock("@/lib/api/browser", () => ({ getBrowserApiClient: () => api }));
vi.mock("@/features/account/components/addresses/address-location-picker", () => ({
    AddressLocationPicker: () => <div role="region" aria-label="موقعیت اختیاری روی نقشه" />,
}));

import { AddressesView } from "@/features/account/components/addresses/addresses-view";

type Address = ApiSchemas["Address"];
const addressId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const address: Address = {
    id: addressId,
    userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    title: "خانه",
    receiverName: "مشتری واقعی",
    receiverPhone: "09123456789",
    province: "تهران",
    city: "تهران",
    address: "خیابان نمونه، پلاک ۱۲",
    postalCode: "1234567890",
    unit: null,
    plaque: "۱۲",
    latitude: null,
    longitude: null,
    isDefault: true,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
};

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value() { this.setAttribute("open", ""); } });
Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value() { this.removeAttribute("open"); } });

let addressList: Address[] = [];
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

async function mount() {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root!.render(<QueryClientProvider client={createQueryClient()}><AddressesView /></QueryClientProvider>));
    await waitForText("آدرس‌های من");
}

async function clickButton(label: string) {
    const button = [...(host?.querySelectorAll("button") ?? [])].find(item => item.textContent?.includes(label));
    expect(button).toBeDefined();
    await act(async () => {
        button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

async function setField(id: string, value: string) {
    const input = host?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`);
    expect(input).toBeDefined();
    const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    expect(setter).toBeDefined();
    await act(async () => {
        setter?.call(input, value);
        input?.dispatchEvent(new Event("input", { bubbles: true }));
        input?.dispatchEvent(new Event("change", { bubbles: true }));
    });
}

beforeEach(() => {
    addressList = [];
    api.get.mockReset();
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
    api.get.mockImplementation(async path => {
        if (path === "/users/me/addresses") return { data: { data: addressList } };
        throw new Error(`Unexpected test request: ${path}`);
    });
    api.post.mockImplementation(async () => {
        addressList = [address];
        return { data: { data: address } };
    });
});

afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
});

describe("address creation dialog", () => {
    it("creates through the existing validated form, closes, refreshes the real address list, and announces success", async () => {
        await mount();
        await clickButton("آدرس جدید");
        expect(host?.querySelector("dialog")?.hasAttribute("open")).toBe(true);
        expect(host?.textContent).toContain("ثبت نشانی جدید");

        await setField("address-title", "خانهٔ دوم");
        await setField("address-receiverName", address.receiverName);
        await setField("address-receiverPhone", address.receiverPhone);
        await setField("address-province", address.province);
        await setField("address-city", address.city);
        await setField("address-postalCode", address.postalCode);
        await setField("address-address", address.address);
        await setField("address-plaque", "۱۲");
        await clickButton("ذخیره آدرس");

        await waitForText("نشانی با موفقیت ذخیره شد.");
        expect(api.post).toHaveBeenCalledWith("/users/me/addresses", expect.objectContaining({ body: expect.objectContaining({ title: "خانهٔ دوم", receiverName: address.receiverName }) }));
        expect(host?.querySelector("dialog")?.hasAttribute("open")).toBe(false);
        expect(host?.textContent).toContain(address.address);
        expect(host?.textContent).toContain("نشانی با موفقیت ذخیره شد.");
    });

    it("keeps address editing available and reports a successful update", async () => {
        addressList = [address];
        api.patch.mockResolvedValue({ data: { data: { ...address, title: "محل کار" } } });
        await mount();
        await waitForText("مشتری واقعی");
        await clickButton("ویرایش");
        expect(host?.textContent).toContain("ویرایش آدرس");
        await setField("address-title", "محل کار");
        await clickButton("ذخیره تغییرات");
        await waitForText("نشانی با موفقیت به‌روزرسانی شد.");
        expect(api.patch).toHaveBeenCalledWith(`/users/me/addresses/${addressId}`, expect.objectContaining({ body: expect.objectContaining({ title: "محل کار" }) }));
    });
});
