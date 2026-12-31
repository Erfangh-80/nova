// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const routerPush = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush }) }));

import { ProductSearchForm } from "@/features/products/components/product-search-form";
import { ProductSortControl } from "@/features/products/components/product-sort-control";
import type { ProductListFilters } from "@/features/products/types/product-list-filters";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const categoryId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const filters: ProductListFilters = {
    search: "old search",
    categoryIds: [categoryId],
    minPrice: "120000",
    maxPrice: "480000",
    sort: "price_desc",
    page: 4,
};

let host: HTMLDivElement;
let root: Root;

function render(element: ReactNode) {
    return root.render(element);
}

async function setInputValue(input: HTMLInputElement, value: string) {
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
        setter?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
    });
}

beforeEach(async () => {
    routerPush.mockReset();
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => render(<ProductSearchForm filters={filters} />));
});

afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});

describe("product listing toolbar controls", () => {
    it("submits icon-button search without dropping filters and resets the page", async () => {
        const form = host.querySelector("form")!;
        const input = host.querySelector<HTMLInputElement>('input[name="search"]')!;
        const button = host.querySelector<HTMLButtonElement>('button[aria-label="جست‌وجو"]')!;

        expect(button.querySelector("svg.lucide-search")).toBeTruthy();
        expect(button.textContent).toBe("");
        await setInputValue(input, "  kettle  ");
        await act(async () => button.click());
        expect(routerPush).toHaveBeenLastCalledWith(
            `/products?search=kettle&categoryIds=${categoryId}&minPrice=120000&maxPrice=480000&sort=price_desc`,
        );
        expect(form.getAttribute("aria-busy")).toBe("false");
    });

    it("uses the form submit path for Enter submissions while keeping the existing filters", async () => {
        const form = host.querySelector("form")!;
        const input = host.querySelector<HTMLInputElement>('input[name="search"]')!;
        await setInputValue(input, "heater");
        await act(async () => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
        expect(routerPush).toHaveBeenLastCalledWith(
            `/products?search=heater&categoryIds=${categoryId}&minPrice=120000&maxPrice=480000&sort=price_desc`,
        );
    });

    it("shows three directly clickable sort options and preserves category and price URL filters", async () => {
        await act(async () => render(<ProductSortControl filters={filters} />));
        const sortGroup = host.querySelector('[role="group"][aria-label="مرتب‌سازی محصولات"]');
        expect(sortGroup).toBeTruthy();
        const buttons = [...host.querySelectorAll<HTMLButtonElement>("button")];
        expect(buttons.map((button) => button.textContent)).toEqual(["جدیدترین", "ارزان‌ترین", "گران‌ترین"]);
        expect(buttons[0].getAttribute("aria-pressed")).toBe("false");
        expect(buttons[1].getAttribute("aria-pressed")).toBe("false");
        expect(buttons[2].getAttribute("aria-pressed")).toBe("true");
        await act(async () => buttons[2].click());
        expect(routerPush).not.toHaveBeenCalled();

        await act(async () => buttons[0].click());
        expect(routerPush).toHaveBeenLastCalledWith(
            `/products?search=old+search&categoryIds=${categoryId}&minPrice=120000&maxPrice=480000`,
        );
        await act(async () => render(<ProductSortControl filters={{ ...filters, sort: "newest" }} />));
        expect(host.querySelectorAll<HTMLButtonElement>("button")[0].getAttribute("aria-pressed")).toBe("true");

        await act(async () => host.querySelectorAll<HTMLButtonElement>("button")[1].click());
        expect(routerPush).toHaveBeenLastCalledWith(
            `/products?search=old+search&categoryIds=${categoryId}&minPrice=120000&maxPrice=480000&sort=price_asc`,
        );
        await act(async () => render(<ProductSortControl filters={{ ...filters, sort: "price_asc" }} />));
        await act(async () => host.querySelectorAll<HTMLButtonElement>("button")[2].click());
        expect(routerPush).toHaveBeenLastCalledWith(
            `/products?search=old+search&categoryIds=${categoryId}&minPrice=120000&maxPrice=480000&sort=price_desc`,
        );
    });
});
