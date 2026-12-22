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
let motionReduced = false;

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
    // happy-dom exposes an IntersectionObserver that does not deliver entries;
    // exercise the component's supported no-observer fallback in interaction tests.
    Object.defineProperty(globalThis, "IntersectionObserver", {
        configurable: true,
        value: undefined,
    });
    direction = "rtl";
    offset = 0;
    const nativeGetComputedStyle = window.getComputedStyle.bind(window);
    window.getComputedStyle = ((element: Element, pseudoElement?: string | null) => {
        const styles = nativeGetComputedStyle(element, pseudoElement);
        if (element.hasAttribute("aria-roledescription")) {
            return new Proxy(styles, {
                get(target, property) {
                    return property === "direction"
                        ? direction
                        : Reflect.get(target, property, target);
                },
            });
        }
        return styles;
    }) as typeof window.getComputedStyle;
    Object.defineProperty(window, "matchMedia", {
        configurable: true,
        value: vi.fn((query: string) => ({
            matches: query.includes("prefers-reduced-motion") && motionReduced,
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
            return this.hasAttribute("aria-roledescription") ? viewportWidth : cardWidth;
        },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
        configurable: true,
        get() {
            return this.hasAttribute("aria-roledescription") ? count * cardWidth : cardWidth;
        },
    });
    HTMLElement.prototype.getBoundingClientRect = function () {
        if (this.hasAttribute("aria-roledescription")) return rect(0, viewportWidth);
        if (this.hasAttribute("data-product-slide")) {
            const slides = Array.from(this.parentElement?.querySelectorAll<HTMLElement>("[data-product-slide]") ?? []);
            const index = slides.indexOf(this as HTMLElement);
            if (direction === "rtl") {
                const right = viewportWidth - index * cardWidth + offset;
                return rect(right - cardWidth, right);
            }
            const left = index * cardWidth - offset;
            return rect(left, left + cardWidth);
        }
        return rect(0, 0);
    };
    HTMLElement.prototype.scrollBy = function (options?: ScrollToOptions | number) {
        if (!this.hasAttribute("aria-roledescription") || typeof options !== "object" || !options) return;
        const horizontalDelta = options.left ?? 0;
        const maxOffset = Math.max(0, count * cardWidth - viewportWidth);
        offset = Math.max(0, Math.min(maxOffset, offset + (direction === "rtl" ? -horizontalDelta : horizontalDelta)));
        this.dispatchEvent(new Event("scroll"));
    };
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

    return {
        host,
        track: host.querySelector<HTMLElement>("[aria-roledescription=carousel]"),
        next: host.querySelector<HTMLButtonElement>("button[aria-label='محصولات بعدی']"),
        previous: host.querySelector<HTMLButtonElement>("button[aria-label='محصولات قبلی']"),
    };
}

afterEach(async () => {
    if (root) {
        await act(async () => root!.unmount());
    }
    host?.remove();
    root = undefined;
    host = undefined;
    vi.useRealTimers();
    motionReduced = false;
});

describe("product slider interactions", () => {
    it("moves exactly one product per click and stops at both ends in RTL", async () => {
        const slider = await mountSlider();
        expect(slider.next?.disabled).toBe(false);
        expect(slider.previous?.disabled).toBe(true);

        await act(async () => slider.next?.click());
        expect(offset).toBe(100);
        expect(slider.previous?.disabled).toBe(false);

        await act(async () => slider.previous?.click());
        expect(offset).toBe(0);
        expect(slider.previous?.disabled).toBe(true);

        await act(async () => slider.previous?.click());
        expect(offset).toBe(0);

        await act(async () => {
            slider.next?.click();
            slider.next?.click();
            slider.next?.click();
        });
        expect(offset).toBe(300);
        expect(slider.next?.disabled).toBe(true);
    });

    it("autoplays, pauses on hover and manual input, then resumes without duplicate timers", async () => {
        vi.useFakeTimers();
        const pageScrollIntoView = vi.fn();
        HTMLElement.prototype.scrollIntoView = pageScrollIntoView;
        const slider = await mountSlider();
        const sliderRoot = slider.track?.parentElement;
        expect(sliderRoot).not.toBeNull();
        expect(vi.getTimerCount()).toBe(1);

        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });
        expect(offset).toBeGreaterThan(0);
        expect(pageScrollIntoView).not.toHaveBeenCalled();
        expect(slider.track?.scrollTop).toBe(0);

        const offsetOnHover = offset;
        await act(async () => {
            sliderRoot?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
        });
        await act(async () => {
            vi.advanceTimersByTime(10_000);
        });
        expect(offset).toBe(offsetOnHover);

        await act(async () => sliderRoot?.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse" })));
        await act(async () => {
            slider.next?.click();
            // Drain the scheduled scroll-position animation frame before
            // asserting that the autoplay and interaction timers are singular.
            vi.advanceTimersByTime(20);
        });
        expect(vi.getTimerCount()).toBe(1);

        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });
        expect(vi.getTimerCount()).toBe(1);
        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });
        expect(offset).toBe(300);
        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });
        expect(offset).toBe(200);

        await act(async () => root!.unmount());
        root = undefined;
        expect(vi.getTimerCount()).toBe(0);
    });

    it("updates its position after native touch scrolling and works in LTR", async () => {
        const slider = await mountSlider({ dir: "ltr" });
        const track = slider.track!;
        await act(async () => {
            track.dispatchEvent(new Event("touchstart", { bubbles: true }));
            offset = 100;
            track.dispatchEvent(new Event("scroll"));
            track.dispatchEvent(new Event("touchend", { bubbles: true }));
        });

        await act(async () => slider.next?.click());
        expect(offset).toBeGreaterThan(100);
    });

    it("does not autoplay or enable navigation when all items already fit", async () => {
        vi.useFakeTimers();
        const slider = await mountSlider({ itemCount: 2, width: 200, itemWidth: 100 });
        expect(slider.next?.disabled).toBe(true);
        expect(slider.previous?.disabled).toBe(true);
        expect(vi.getTimerCount()).toBe(0);
        await act(async () => vi.advanceTimersByTime(20_000));
        expect(offset).toBe(0);
    });

    it("respects reduced motion by not starting autoplay", async () => {
        vi.useFakeTimers();
        motionReduced = true;
        const slider = await mountSlider();
        expect(vi.getTimerCount()).toBe(0);
        await act(async () => vi.advanceTimersByTime(20_000));
        expect(offset).toBe(0);
        await act(async () => slider.next?.click());
        expect(offset).toBeGreaterThan(0);
    });
});
