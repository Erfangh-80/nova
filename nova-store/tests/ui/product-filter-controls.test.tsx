// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const routerPush = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush }) }));

import { ProductFilterSidebar } from "@/features/products/components/product-filter-sidebar";
import type { ProductListFilters } from "@/features/products/types/product-list-filters";
import type { ApiSchemas } from "@/lib/api/types";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Category = ApiSchemas["Category"];
const categories: Category[] = [
    {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        name: "خانه",
        slug: "home",
        description: null,
        parentId: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
    },
    {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        name: "آشپزخانه",
        slug: "kitchen",
        description: null,
        parentId: categoriesRootId(),
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
    },
];

function categoriesRootId() {
    return "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
}

const priceBounds = { min: "100000", max: "500000" };
const baseFilters: ProductListFilters = {
    categoryIds: [],
    sort: "price_desc",
    page: 2,
};

let host: HTMLDivElement;
let root: Root;

function render(filters: ProductListFilters) {
    return root.render(
        <ProductFilterSidebar
            categories={categories}
            filters={filters}
            priceBounds={priceBounds}
        />,
    );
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
    await act(async () => render(baseFilters));
});

afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});

describe("product filter controls", () => {
    it("keeps all category checkboxes visible, selectable, and synchronized to URL-derived filters", async () => {
        const first = host.querySelector<HTMLInputElement>(`input[aria-label="انتخاب دسته ${categories[0].name}"]`);
        const second = host.querySelector<HTMLInputElement>(`input[aria-label="انتخاب دسته ${categories[1].name}"]`);
        expect(first?.type).toBe("checkbox");
        expect(second?.type).toBe("checkbox");
        expect(first?.checked).toBe(false);
        expect(second?.checked).toBe(false);

        await act(async () => first?.closest("label")?.click());
        expect(routerPush).toHaveBeenLastCalledWith(
            `/products?categoryIds=${categories[0].id}&sort=price_desc`,
        );

        const selectedFirst: ProductListFilters = {
            ...baseFilters,
            categoryIds: [categories[0].id],
        };
        await act(async () => render(selectedFirst));
        expect(host.querySelector<HTMLInputElement>(`input[aria-label="انتخاب دسته ${categories[0].name}"]`)?.checked).toBe(true);
        expect(host.querySelector<HTMLInputElement>(`input[aria-label="انتخاب دسته ${categories[1].name}"]`)?.checked).toBe(false);
        await act(async () => host.querySelector<HTMLInputElement>(`input[aria-label="انتخاب دسته ${categories[1].name}"]`)?.closest("label")?.click());
        expect(routerPush).toHaveBeenLastCalledWith(`/products?categoryIds=${categories[0].id}&categoryIds=${categories[1].id}&sort=price_desc`);

        const selectedBoth: ProductListFilters = {
            ...selectedFirst,
            categoryIds: [categories[0].id, categories[1].id],
        };
        await act(async () => render(selectedBoth));
        expect(host.querySelectorAll<HTMLInputElement>("input[type=checkbox]:checked")).toHaveLength(4);

        await act(async () => host.querySelector<HTMLInputElement>(`input[aria-label="انتخاب دسته ${categories[0].name}"]`)?.closest("label")?.click());
        expect(routerPush).toHaveBeenLastCalledWith(`/products?categoryIds=${categories[1].id}&sort=price_desc`);

        const selectedSecond: ProductListFilters = {
            ...selectedBoth,
            categoryIds: [categories[1].id],
        };
        await act(async () => render(selectedSecond));
        const selectedCheckboxes = [...host.querySelectorAll<HTMLInputElement>("input[type=checkbox]")].filter((input) => input.checked);
        expect(selectedCheckboxes).toHaveLength(2);
        expect(selectedCheckboxes.every((input) => input.getAttribute("aria-label")?.includes(categories[1].name))).toBe(true);
        await act(async () => selectedCheckboxes[0].click());
        expect(routerPush).toHaveBeenLastCalledWith(`/products?sort=price_desc`);
    });

    it("keeps category and price accordions independent and restores checked states after collapsing", async () => {
        const categoryToggle = host.querySelector<HTMLButtonElement>('button[aria-controls="category-filter-panel-desktop"]');
        const priceToggle = host.querySelector<HTMLButtonElement>('button[aria-controls="price-filter-panel-desktop"]');
        expect(categoryToggle?.getAttribute("aria-expanded")).toBe("true");
        expect(priceToggle?.getAttribute("aria-expanded")).toBe("true");

        await act(async () => categoryToggle?.click());
        expect(categoryToggle?.getAttribute("aria-expanded")).toBe("false");
        expect(host.querySelector("#category-filter-panel-desktop")).toBeNull();
        expect(priceToggle?.getAttribute("aria-expanded")).toBe("true");
        expect(host.querySelector("#price-filter-panel-desktop")).toBeTruthy();

        await act(async () => render({ ...baseFilters, categoryIds: [categories[0].id] }));
        await act(async () => categoryToggle?.click());
        const checkedCopies = host.querySelectorAll<HTMLInputElement>(`input[aria-label="انتخاب دسته ${categories[0].name}"]:checked`);
        expect(checkedCopies).toHaveLength(2);

        const freshPriceToggle = host.querySelector<HTMLButtonElement>('button[aria-controls="price-filter-panel-desktop"]');
        await act(async () => freshPriceToggle?.click());
        expect(freshPriceToggle?.getAttribute("aria-expanded")).toBe("false");
        expect(host.querySelector("#category-filter-panel-desktop")).toBeTruthy();
        expect(host.querySelector("#price-filter-panel-desktop")).toBeNull();
    });

    it("keeps URL-restored prices visible but does not treat them as manual slider activation", async () => {
        await act(async () => render({
            ...baseFilters,
            minPrice: "150000",
            maxPrice: "400000",
        }));
        const minInput = host.querySelector<HTMLInputElement>("#product-price-min-desktop");
        const maxInput = host.querySelector<HTMLInputElement>("#product-price-max-desktop");
        const minSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداقل قیمت"]');
        const maxSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداکثر قیمت"]');
        expect(minInput?.value).toBe("۱۵۰٬۰۰۰");
        expect(maxInput?.value).toBe("۴۰۰٬۰۰۰");
        expect(minSlider?.disabled).toBe(true);
        expect(maxSlider?.disabled).toBe(true);

        await setInputValue(minInput!, "۱۵۰۰۰۰");
        expect(minSlider?.disabled).toBe(true);
        await setInputValue(maxInput!, "۴۰۰۰۰۰");
        expect(minSlider?.disabled).toBe(false);
        expect(maxSlider?.disabled).toBe(false);
    });

    it("synchronizes both numeric price fields and range handles, clamps crossed values, and applies through the URL", async () => {
        const minInput = host.querySelector<HTMLInputElement>("#product-price-min-desktop");
        const maxInput = host.querySelector<HTMLInputElement>("#product-price-max-desktop");
        const minSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداقل قیمت"]');
        const maxSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداکثر قیمت"]');
        expect(minInput).toBeTruthy();
        expect(maxInput).toBeTruthy();
        expect(minSlider).toBeTruthy();
        expect(maxSlider).toBeTruthy();
        expect(minSlider?.disabled).toBe(true);
        expect(maxSlider?.disabled).toBe(true);
        expect(routerPush).not.toHaveBeenCalled();

        await setInputValue(minInput!, "۱۵۰۰۰۰");
        expect(minSlider?.value).toBe("150000");
        expect(minSlider?.disabled).toBe(true);

        await setInputValue(maxInput!, "۴۰۰۰۰۰");
        expect(maxSlider?.value).toBe("400000");
        expect(minSlider?.disabled).toBe(false);
        expect(maxSlider?.disabled).toBe(false);
        const activeTrack = host.querySelector<HTMLElement>(".nova-price-range > div");
        expect(activeTrack?.style.background).toContain("12.5%");
        expect(activeTrack?.style.background).toContain("75%");

        await setInputValue(minSlider!, "200000");
        expect(minInput?.value).toBe("۲۰۰٬۰۰۰");
        await setInputValue(maxSlider!, "350000");
        expect(maxInput?.value).toBe("۳۵۰٬۰۰۰");

        await setInputValue(minInput!, "450000");
        expect(minSlider?.value).toBe("450000");
        expect(maxSlider?.value).toBe("450000");
        expect(minInput?.value).toBe("۴۵۰٬۰۰۰");
        expect(maxInput?.value).toBe("۴۵۰٬۰۰۰");

        await act(async () => {
            host.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        });
        expect(routerPush).toHaveBeenLastCalledWith("/products?minPrice=450000&maxPrice=450000&sort=price_desc");
    });

    it("keeps repeated slider movement exact in both directions, applies integer URL values, then clears and reapplies", async () => {
        const minInput = host.querySelector<HTMLInputElement>("#product-price-min-desktop");
        const maxInput = host.querySelector<HTMLInputElement>("#product-price-max-desktop");
        const minSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداقل قیمت"]');
        const maxSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداکثر قیمت"]');

        await setInputValue(minInput!, "۱۲۵۰۰۰");
        await setInputValue(maxInput!, "۴۷۵۰۰۰");
        for (const value of ["200001", "349999", "150001", "400000", "123456"]) {
            await setInputValue(minSlider!, value);
            expect(minSlider?.value).toBe(value);
            expect(minSlider?.min).toBe("100000");
            expect(minSlider?.max).toBe("500000");
            expect(maxSlider?.min).toBe("100000");
            expect(maxSlider?.max).toBe("500000");
            expect(minInput?.value).toBe(BigInt(value).toLocaleString("fa-IR"));
            expect(minInput?.value).not.toMatch(/[.٫]/);
        }
        for (const value of ["450000", "499999", "300000", "475000", "234567"]) {
            await setInputValue(maxSlider!, value);
            expect(maxSlider?.value).toBe(value);
            expect(maxInput?.value).toBe(BigInt(value).toLocaleString("fa-IR"));
            expect(maxInput?.value).not.toMatch(/[.٫]/);
        }

        await setInputValue(minSlider!, "400000");
        expect(minSlider?.value).toBe("234567");
        expect(minInput?.value).toBe("۲۳۴٬۵۶۷");
        await setInputValue(maxSlider!, "100000");
        expect(maxSlider?.value).toBe("234567");
        expect(maxInput?.value).toBe("۲۳۴٬۵۶۷");
        await setInputValue(minSlider!, "123456");
        expect(minInput?.value).toBe("۱۲۳٬۴۵۶");

        await act(async () => {
            host.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        });
        expect(routerPush).toHaveBeenLastCalledWith("/products?minPrice=123456&maxPrice=234567&sort=price_desc");

        const clearButton = [...host.querySelectorAll<HTMLButtonElement>("button")]
            .find((button) => button.textContent?.includes("پاک‌کردن"));
        await act(async () => clearButton?.click());
        expect(routerPush).toHaveBeenLastCalledWith("/products?sort=price_desc");
        await setInputValue(minInput!, "۱۸۰۰۰۰");
        await setInputValue(maxInput!, "۴۸۰۰۰۰");
        await act(async () => {
            host.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        });
        expect(routerPush).toHaveBeenLastCalledWith("/products?minPrice=180000&maxPrice=480000&sort=price_desc");
    });

    it("rounds decimal API/input prices to integer Toman and clears stale slider values and URL filters", async () => {
        const minInput = host.querySelector<HTMLInputElement>("#product-price-min-desktop");
        const maxInput = host.querySelector<HTMLInputElement>("#product-price-max-desktop");
        const minSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداقل قیمت"]');
        const maxSlider = host.querySelector<HTMLInputElement>('input[aria-label="دستگیره حداکثر قیمت"]');

        await setInputValue(minInput!, "2053970.59");
        expect(minInput?.value).toBe("۲٬۰۵۳٬۹۷۱");
        await setInputValue(maxInput!, "54921459.78");
        expect(maxInput?.value).toBe("۵۴٬۹۲۱٬۴۶۰");
        expect(minSlider?.step).toBe("1");
        expect(maxSlider?.step).toBe("1");
        expect(minSlider?.value).toBe("2053971");
        expect(maxSlider?.value).toBe("54921460");
        expect(minSlider?.getAttribute("aria-valuetext")).toBe("۲٬۰۵۳٬۹۷۱ تومان");
        expect(maxSlider?.getAttribute("aria-valuetext")).toBe("۵۴٬۹۲۱٬۴۶۰ تومان");
        expect(minInput?.value).not.toMatch(/\./);
        expect(maxInput?.value).not.toMatch(/\./);

        const clearButton = [...host.querySelectorAll<HTMLButtonElement>("button")]
            .find((button) => button.textContent?.includes("پاک‌کردن"));
        expect(clearButton).toBeTruthy();
        await act(async () => clearButton?.click());
        expect(minInput?.value).toBe("");
        expect(maxInput?.value).toBe("");
        expect(minSlider?.disabled).toBe(true);
        expect(maxSlider?.disabled).toBe(true);
        expect(minSlider?.min).toBe("100000");
        expect(maxSlider?.max).toBe("500000");
        expect(routerPush).toHaveBeenLastCalledWith("/products?sort=price_desc");
    });
});
