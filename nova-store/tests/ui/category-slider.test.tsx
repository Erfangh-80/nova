// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CategorySlider } from "@/features/home/components/category-slider";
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
let reducedMotion = false;
const viewportWidth = 200;
const cardWidth = 100;

function configureBrowser() {
    offset = 0;
    const nativeGetComputedStyle = window.getComputedStyle.bind(window);
    window.getComputedStyle = ((element: Element, pseudoElement?: string | null) => {
        const styles = nativeGetComputedStyle(element, pseudoElement);
        if (element.getAttribute("aria-roledescription") === "carousel") {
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
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) =>
        window.setTimeout(() => callback(performance.now()), 0),
    );
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => window.clearTimeout(id));

    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
        configurable: true,
        get() {
            return this.getAttribute("aria-roledescription") === "carousel" ? viewportWidth : cardWidth;
        },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
        configurable: true,
        get() {
            return this.getAttribute("aria-roledescription") === "carousel" ? categories.length * cardWidth : cardWidth;
        },
    });
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
        configurable: true,
        get() {
            return this.hasAttribute("data-category-index") ? cardWidth : 0;
        },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollLeft", {
        configurable: true,
        get() {
            if (this.getAttribute("aria-roledescription") !== "carousel") return 0;
            return direction === "rtl" ? -offset : offset;
        },
        set(value: number) {
            if (this.getAttribute("aria-roledescription") === "carousel") {
                offset = value === 0 ? 0 : direction === "rtl" ? -value : value;
            }
        },
    });
    HTMLElement.prototype.scrollBy = function (options?: ScrollToOptions | number) {
        if (this.getAttribute("aria-roledescription") !== "carousel" || typeof options !== "object" || !options) return;
        const left = options.left ?? 0;
        const maxOffset = categories.length * cardWidth - viewportWidth;
        offset = Math.max(0, Math.min(maxOffset, offset + (direction === "rtl" ? -left : left)));
        this.dispatchEvent(new Event("scroll"));
    };
    HTMLElement.prototype.scrollTo = function (options?: ScrollToOptions | number) {
        if (this.getAttribute("aria-roledescription") !== "carousel") return;
        const left = typeof options === "number" ? options : options?.left ?? 0;
        offset = left === 0 ? 0 : direction === "rtl" ? -left : left;
    };
}

async function flushPositionUpdate() {
    await act(async () => {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    });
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
        root!.render(
            <CategorySlider
                itemCount={categories.length}
                itemKey={categories.map((category) => category.id).join("|")}
            >
                {categories.map((category, index) => (
                    <a key={category.id} data-category-index={index} href={`/products?categoryId=${category.id}`}>
                        {category.name}
                    </a>
                ))}
            </CategorySlider>,
        );
        await Promise.resolve();
    });
    await flushPositionUpdate();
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
    vi.restoreAllMocks();
    reducedMotion = false;
});

describe("homepage category slider", () => {
    it("renders each API category once and keeps every link available to assistive technology", async () => {
        const slider = await mountSlider();
        expect(slider.track?.querySelectorAll("a[data-category-index]")).toHaveLength(5);
        expect(slider.track?.querySelectorAll('a[aria-hidden="true"]')).toHaveLength(0);
        expect(slider.track?.querySelector("a")?.textContent).toContain("دسته 1");
        expect(slider.track?.getAttribute("role")).toBe("region");
        expect(offset).toBe(0);
    });

    it("moves by one category in RTL and stops at each end", async () => {
        const slider = await mountSlider();
        expect(slider.previous?.disabled).toBe(true);
        expect(slider.next?.disabled).toBe(false);

        await act(async () => slider.next?.click());
        expect(offset).toBe(100);
        await flushPositionUpdate();
        expect(slider.previous?.disabled).toBe(false);

        await act(async () => slider.previous?.click());
        expect(offset).toBe(0);
        await flushPositionUpdate();

        for (let index = 0; index < 3; index += 1) {
            await act(async () => slider.next?.click());
            await flushPositionUpdate();
        }
        expect(offset).toBe(300);
        expect(slider.next?.disabled).toBe(true);
    });

    it("supports LTR controls and respects reduced motion", async () => {
        reducedMotion = true;
        const slider = await mountSlider("ltr");
        const scrollBy = vi.spyOn(HTMLElement.prototype, "scrollBy");
        await act(async () => slider.next?.click());
        expect(offset).toBe(100);
        expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ behavior: "instant" }));
        expect(document.documentElement.dir).toBe("ltr");
    });

    it("does not register an autoplay interval", async () => {
        const setInterval = vi.spyOn(window, "setInterval");
        await mountSlider();
        expect(setInterval).not.toHaveBeenCalled();
    });
});
