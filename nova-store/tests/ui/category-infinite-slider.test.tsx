// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CategoryInfiniteSlider } from "@/features/home/components/category-infinite-slider";
import type { ApiSchemas } from "@/lib/api/types";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Category = ApiSchemas["Category"];
const categories: Category[] = Array.from({ length: 5 }, (_, index) => ({
    id: `category-${index}`,
    name: `دسته ${index + 1}`,
    slug: `category-${index}`,
    description: null,
    parentId: null,
    createdAt: "2026-12-16T10:00:00.000Z",
    updatedAt: "2026-12-16T10:00:00.000Z",
}));

let host: HTMLDivElement | undefined;
let root: Root | undefined;
let offset = 0;
let direction: "rtl" | "ltr" = "rtl";
let reducedMotion = true;

function rect(left: number, right: number): DOMRect {
    return {
        x: left,
        y: 0,
        left,
        right,
        top: 0,
        bottom: 100,
        width: right - left,
        height: 100,
        toJSON: () => ({}),
    } as DOMRect;
}

function configureBrowser() {
    offset = 0;
    const nativeGetComputedStyle = window.getComputedStyle.bind(window);
    window.getComputedStyle = ((element: Element, pseudoElement?: string | null) => {
        const styles = nativeGetComputedStyle(element, pseudoElement);
        if (element.hasAttribute("aria-roledescription")) {
            return new Proxy(styles, {
                get(target, property) {
                    return property === "direction" ? direction : Reflect.get(target, property, target);
                },
            });
        }
        return styles;
    }) as typeof window.getComputedStyle;
    Object.defineProperty(window, "matchMedia", {
        configurable: true,
        value: vi.fn((query: string) => ({
            matches: query.includes("prefers-reduced-motion") && reducedMotion,
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(),
        })),
    });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
        configurable: true,
        get() {
            return this.hasAttribute("aria-roledescription") ? 200 : 100;
        },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
        configurable: true,
        get() {
            return this.hasAttribute("aria-roledescription") ? categories.length * 3 * 100 : 100;
        },
    });
    HTMLElement.prototype.getBoundingClientRect = function () {
        if (this.hasAttribute("aria-roledescription")) return rect(0, 200);
        const index = Number(this.getAttribute("data-category-index"));
        if (Number.isFinite(index)) {
            if (direction === "rtl") {
                const right = 200 - index * 100 + offset;
                return rect(right - 100, right);
            }
            const left = index * 100 - offset;
            return rect(left, left + 100);
        }
        return rect(0, 0);
    };
    HTMLElement.prototype.scrollBy = function (options?: ScrollToOptions | number) {
        if (!this.hasAttribute("aria-roledescription") || typeof options !== "object" || !options) return;
        const horizontalDelta = options.left ?? 0;
        const maxOffset = categories.length * 3 * 100 - 200;
        offset = Math.max(0, Math.min(maxOffset, offset + (direction === "rtl" ? -horizontalDelta : horizontalDelta)));
        this.dispatchEvent(new Event("scroll"));
    };
    globalThis.ResizeObserver = class {
        observe() {}
        disconnect() {}
        unobserve() {}
    } as unknown as typeof ResizeObserver;
}

async function mountSlider(dir: "rtl" | "ltr" = "rtl") {
    configureBrowser();
    direction = dir;
    document.documentElement.dir = dir;
    host = document.createElement("div");
    host.dir = dir;
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
        root!.render(<CategoryInfiniteSlider categories={categories} />);
        await Promise.resolve();
    });
    return {
        track: host.querySelector<HTMLElement>("[aria-roledescription=carousel]"),
        next: host.querySelector<HTMLButtonElement>("button[aria-label='دسته‌بندی‌های بعدی']"),
        previous: host.querySelector<HTMLButtonElement>("button[aria-label='دسته‌بندی‌های قبلی']"),
    };
}

afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
    vi.useRealTimers();
    reducedMotion = true;
});

describe("homepage category loop slider", () => {
    it("shows every API category and hides technical loop copies from assistive technology", async () => {
        const slider = await mountSlider();
        expect(slider.track?.querySelectorAll("a[data-category-index]")).toHaveLength(15);
        expect(slider.track?.querySelectorAll('[aria-hidden="true"] a')).toHaveLength(10);
        expect(slider.track?.querySelector('[aria-hidden="false"] a')?.textContent).toContain("دسته 1");
        expect(slider.track?.querySelector("[aria-live]")).toBeNull();
        expect(offset).toBe(500);
    });

    it("moves one category per manual action in RTL and loops continuously across the seam", async () => {
        vi.useFakeTimers();
        const slider = await mountSlider();
        await act(async () => slider.next?.click());
        expect(offset).toBe(600);
        await act(async () => slider.previous?.click());
        expect(offset).toBe(500);

        for (let index = 0; index < 5; index += 1) {
            await act(async () => {
                slider.next?.click();
                vi.advanceTimersByTime(150);
            });
        }
        expect(offset).toBe(500);
    });

    it("supports LTR and autoplays at five-second intervals when motion is allowed", async () => {
        vi.useFakeTimers();
        reducedMotion = false;
        const slider = await mountSlider("ltr");
        expect(offset).toBe(500);
        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });
        expect(offset).toBe(600);
        expect(document.documentElement.dir).toBe("ltr");

        for (let index = 0; index < 5; index += 1) {
            await act(async () => {
                slider.next?.click();
                vi.advanceTimersByTime(150);
            });
        }
        expect(offset).toBe(600);
    });
});
