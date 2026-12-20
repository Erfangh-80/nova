"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

type Direction = "previous" | "next";
type SliderState = {
    activeIndex: number;
    canScroll: boolean;
    atStart: boolean;
    atEnd: boolean;
    step: number;
    rtl: boolean;
};

type Props = {
    children: ReactNode;
    itemCount: number;
    itemKey: string;
    heading: ReactNode;
    label: string;
};

function measureSlider(track: HTMLDivElement): SliderState {
    const slides = Array.from(
        track.querySelectorAll<HTMLElement>("[data-product-slide]"),
    );
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const direction = window.getComputedStyle(track).direction;
    const rtl = direction === "rtl";
    const trackRect = track.getBoundingClientRect();
    const firstRect = slides[0]?.getBoundingClientRect();
    const firstOffset = firstRect
        ? rtl
            ? firstRect.right - trackRect.right
            : trackRect.left - firstRect.left
        : 0;
    let activeIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    slides.forEach((slide, index) => {
        const rect = slide.getBoundingClientRect();
        const distance = Math.abs(
            rtl ? trackRect.right - rect.right : rect.left - trackRect.left,
        );
        if (distance < nearestDistance) {
            nearestDistance = distance;
            activeIndex = index;
        }
    });

    const lastRect = slides[slides.length - 1]?.getBoundingClientRect();
    const endOffset = lastRect
        ? rtl
            ? trackRect.left - lastRect.left
            : lastRect.right - trackRect.right
        : 0;
    const firstWidth = slides[0]?.getBoundingClientRect().width ?? 0;
    const step = firstWidth > 0
        ? Math.max(1, Math.floor(track.clientWidth / firstWidth))
        : 1;

    return {
        activeIndex,
        canScroll: maxScroll > 1 && slides.length > 1,
        atStart: Math.abs(firstOffset) <= 1,
        atEnd: Math.abs(endOffset) <= 1,
        step,
        rtl,
    };
}

export function ProductSliderTrack({ children, itemCount, itemKey, heading, label }: Props) {
    const trackRef = useRef<HTMLDivElement>(null);
    const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const moveRef = useRef<(direction: Direction) => void>(() => undefined);
    const [activeIndex, setActiveIndex] = useState(0);
    const [canScroll, setCanScroll] = useState(false);
    const [rtl, setRtl] = useState(true);
    const [hovered, setHovered] = useState(false);
    const [interactionPaused, setInteractionPaused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(true);

    const updatePosition = useCallback(() => {
        const track = trackRef.current;
        if (!track) return;
        const state = measureSlider(track);
        setActiveIndex((current) => current === state.activeIndex ? current : state.activeIndex);
        setCanScroll((current) => current === state.canScroll ? current : state.canScroll);
        setRtl((current) => current === state.rtl ? current : state.rtl);
    }, []);

    const scrollToSlide = useCallback(
        (index: number, behavior?: ScrollBehavior) => {
            const track = trackRef.current;
            if (!track || itemCount < 1) return;
            const slides = track.querySelectorAll<HTMLElement>("[data-product-slide]");
            const nextIndex = (index + itemCount) % itemCount;
            const slide = slides[nextIndex];
            if (!slide) return;

            const { rtl } = measureSlider(track);
            const trackRect = track.getBoundingClientRect();
            const slideRect = slide.getBoundingClientRect();
            const horizontalDelta = rtl
                ? slideRect.right - trackRect.right
                : slideRect.left - trackRect.left;

            if (Math.abs(horizontalDelta) < 1) return;
            track.scrollBy({
                left: horizontalDelta,
                top: 0,
                behavior: behavior ?? (reducedMotion ? "instant" : "smooth"),
            });
        },
        [itemCount, reducedMotion],
    );

    const pauseAfterInteraction = useCallback(() => {
        setInteractionPaused(true);
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = setTimeout(() => {
            setInteractionPaused(false);
            resumeTimerRef.current = null;
        }, 5000);
    }, []);

    const move = useCallback(
        (direction: Direction) => {
            const track = trackRef.current;
            if (!track) return;
            const state = measureSlider(track);
            if (!state.canScroll) return;

            if (direction === "next") {
                if (state.atEnd) {
                    scrollToSlide(0);
                } else {
                    scrollToSlide(Math.min(itemCount - 1, state.activeIndex + state.step));
                }
            } else if (state.atStart) {
                scrollToSlide(itemCount - 1);
            } else {
                scrollToSlide(Math.max(0, state.activeIndex - state.step));
            }
        },
        [itemCount, scrollToSlide],
    );
    useEffect(() => {
        moveRef.current = move;
    }, [move]);

    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReducedMotion(media.matches);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;

        updatePosition();
        const resizeObserver = new ResizeObserver(updatePosition);
        resizeObserver.observe(track);
        track.querySelectorAll<HTMLElement>("[data-product-slide]").forEach((slide) => {
            resizeObserver.observe(slide);
        });
        return () => resizeObserver.disconnect();
    }, [itemCount, itemKey, updatePosition]);

    useEffect(() => {
        if (!trackRef.current) return;
        scrollToSlide(0, "instant");
        setActiveIndex(0);
        updatePosition();
    }, [itemKey, scrollToSlide, updatePosition]);

    useEffect(() => {
        if (!canScroll || hovered || interactionPaused || reducedMotion) return;

        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") moveRef.current("next");
        }, 5000);
        return () => window.clearInterval(timer);
    }, [canScroll, hovered, interactionPaused, reducedMotion]);

    useEffect(
        () => () => {
            if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        },
        [],
    );

    return (
        <div
            className="space-y-4"
            onPointerEnter={(event) => {
                if (event.pointerType !== "touch") setHovered(true);
            }}
            onPointerLeave={(event) => {
                if (event.pointerType !== "touch") setHovered(false);
            }}
            onFocusCapture={pauseAfterInteraction}
            onPointerDown={pauseAfterInteraction}
            onPointerUp={pauseAfterInteraction}
            onPointerCancel={pauseAfterInteraction}
            onWheel={pauseAfterInteraction}
        >
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0 flex-1">{heading}</div>

                {itemCount > 1 ? (
                    <div className="flex shrink-0 items-center gap-2" aria-label="کنترل اسلایدر">
                        <span className="min-w-12 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">
                            {`${(activeIndex + 1).toLocaleString("fa-IR")} / ${itemCount.toLocaleString("fa-IR")}`}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => {
                                pauseAfterInteraction();
                                move("previous");
                            }}
                            disabled={!canScroll}
                            aria-label={`${label} قبلی`}
                            className="size-9 rounded-xl bg-card"
                        >
                            {rtl
                                ? <ArrowRight aria-hidden="true" className="size-4" />
                                : <ArrowLeft aria-hidden="true" className="size-4" />}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => {
                                pauseAfterInteraction();
                                move("next");
                            }}
                            disabled={!canScroll}
                            aria-label={`${label} بعدی`}
                            className="size-9 rounded-xl bg-card"
                        >
                            {rtl
                                ? <ArrowLeft aria-hidden="true" className="size-4" />
                                : <ArrowRight aria-hidden="true" className="size-4" />}
                        </Button>
                    </div>
                ) : null}
            </div>

            <div
                ref={trackRef}
                onScroll={updatePosition}
                aria-label={label}
                aria-roledescription="carousel"
                className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl border border-border bg-card [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
            >
                {children}
            </div>
        </div>
    );
}
