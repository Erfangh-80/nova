// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProductSliderTrack } from "@/features/products/components/product-slider-track";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let host: HTMLDivElement | undefined;
let offset = 0;
let direction: "rtl" | "ltr" = "rtl";
let count = 5;
let viewportWidth = 200;
let cardWidth = 100;
let reducedMotion = false;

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
            return this.getAttribute("aria-roledescription") === "carousel" ? count * cardWidth : cardWidth;
        },
    });
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
        configurable: true,
        get() {
            return this.hasAttribute("data-product-slide") ? cardWidth : 0;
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
        const maxOffset = Math.max(0, count * cardWidth - viewportWidth);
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

async function mountSlider({
    itemCount = 5,
    width = 200,
    itemWidth = 100,
    dir = "rtl",
}: {
    itemCount?: number;
    width?: number;
    itemWidth?: number;
    dir?: "rtl" | "ltr";
} = {}) {
    configureBrowser();
    count = itemCount;
    viewportWidth = width;
    cardWidth = itemWidth;
    direction = dir;
    document.documentElement.dir = dir;
    offset = 0;
    host = document.createElement("div");
    host.dir = dir;
    document.body.append(host);
    root = createRoot(host);

    await act(async () => {
        root!.render(
            <ProductSliderTrack
                itemCount={itemCount}
                itemKey={`products-${itemCount}`}
                heading={<h2>محصولات</h2>}
                label="محصولات"
            >
                {Array.from({ length: itemCount }, (_, index) => (
                    <article key={index} data-product-slide="true">محصول {index + 1}</article>
                ))}
            </ProductSliderTrack>,
        );
        await Promise.resolve();
    });
    await flushPositionUpdate();

    return {
        track: host.querySelector<HTMLElement>("[aria-roledescription=carousel]"),
        next: host.querySelector<HTMLButtonElement>("button[aria-label='محصولات بعدی']"),
        previous: host.querySelector<HTMLButtonElement>("button[aria-label='محصولات قبلی']"),
    };
}

afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks();
    reducedMotion = false;
});

describe("product slider interactions", () => {
    it("moves one product per action and disables controls at both RTL ends", async () => {
        const slider = await mountSlider();
        expect(slider.next?.disabled).toBe(false);
        expect(slider.previous?.disabled).toBe(true);

        await act(async () => slider.next?.click());
        expect(offset).toBe(100);
        await flushPositionUpdate();
        expect(slider.previous?.disabled).toBe(false);

        await act(async () => slider.previous?.click());
        expect(offset).toBe(0);
        await flushPositionUpdate();
        expect(slider.previous?.disabled).toBe(true);

        await act(async () => slider.previous?.click());
        expect(offset).toBe(0);

        for (let index = 0; index < 3; index += 1) {
            await act(async () => slider.next?.click());
            await flushPositionUpdate();
        }
        expect(offset).toBe(300);
        expect(slider.next?.disabled).toBe(true);
    });

    it("supports native scrolling and direction-aware manual controls in LTR", async () => {
        const slider = await mountSlider({ dir: "ltr" });
        await act(async () => slider.track?.scrollBy({ left: 100 }));
        await flushPositionUpdate();
        expect(offset).toBe(100);
        expect(slider.previous?.disabled).toBe(false);

        await act(async () => slider.next?.click());
        expect(offset).toBe(200);
    });

    it("does not register an autoplay interval", async () => {
        const setInterval = vi.spyOn(window, "setInterval");
        const slider = await mountSlider();
        expect(offset).toBe(0);
        expect(setInterval).not.toHaveBeenCalled();
        expect(slider.next?.disabled).toBe(false);
    });

    it("disables navigation when every item fits in the track", async () => {
        const slider = await mountSlider({ itemCount: 2, width: 200, itemWidth: 100 });
        expect(slider.next?.disabled).toBe(true);
        expect(slider.previous?.disabled).toBe(true);
    });

    it("uses instant programmatic scrolling when reduced motion is requested", async () => {
        reducedMotion = true;
        const slider = await mountSlider();
        const scrollBy = vi.spyOn(HTMLElement.prototype, "scrollBy");
        await act(async () => slider.next?.click());
        expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ behavior: "instant" }));
    });
});
