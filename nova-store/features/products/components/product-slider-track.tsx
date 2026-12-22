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
    rtl: boolean;
};

type Props = {
    children: ReactNode;
    itemCount: number;
    itemKey: string;
    heading: ReactNode;
    label: string;
};

function getActiveSlideIndex(
    slides: NodeListOf<HTMLElement>,
    target: number,
    rtl: boolean,
): number {
    if (slides.length === 0) return 0;

    // Slide positions are monotonic in DOM order, so binary search avoids
    // synchronously measuring every card on each scroll/resize update.
    let low = 0;
    let high = slides.length;
    while (low < high) {
        const middle = low + Math.floor((high - low) / 2);
        const rect = slides[middle]!.getBoundingClientRect();
        const position = rtl ? rect.right : rect.left;
        if (rtl ? position > target : position < target) low = middle + 1;
        else high = middle;
    }

    const candidates = [Math.max(0, low - 1), Math.min(slides.length - 1, low)];
    let activeIndex = candidates[0]!;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const index of candidates) {
        const rect = slides[index]!.getBoundingClientRect();
        const distance = Math.abs((rtl ? rect.right : rect.left) - target);
        if (distance < nearestDistance) {
            nearestDistance = distance;
            activeIndex = index;
        }
    }
    return activeIndex;
}

function measureSlider(track: HTMLDivElement): SliderState {
    const slides = track.querySelectorAll<HTMLElement>("[data-product-slide]");
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const rtl = window.getComputedStyle(track).direction === "rtl";
    const trackRect = track.getBoundingClientRect();
    const firstRect = slides[0]?.getBoundingClientRect();
    const lastRect = slides[slides.length - 1]?.getBoundingClientRect();
    const firstOffset = firstRect
        ? rtl
            ? firstRect.right - trackRect.right
            : trackRect.left - firstRect.left
        : 0;
    const endOffset = lastRect
        ? rtl
            ? trackRect.left - lastRect.left
            : lastRect.right - trackRect.right
        : 0;

    return {
        activeIndex: getActiveSlideIndex(slides, rtl ? trackRect.right : trackRect.left, rtl),
        canScroll: maxScroll > 1 && slides.length > 1,
        atStart: Math.abs(firstOffset) <= 1,
        atEnd: Math.abs(endOffset) <= 1,
        rtl,
    };
}

export function ProductSliderTrack({ children, itemCount, itemKey, heading, label }: Props) {
    const trackRef = useRef<HTMLDivElement>(null);
    const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const positionFrameRef = useRef<number | null>(null);
    const previousItemKeyRef = useRef(itemKey);
    const moveRef = useRef<(direction: Direction, state?: SliderState) => void>(() => undefined);
    const autoplayDirectionRef = useRef<Direction>("next");
    const [canScroll, setCanScroll] = useState(false);
    const [atStart, setAtStart] = useState(true);
    const [atEnd, setAtEnd] = useState(false);
    const [rtl, setRtl] = useState(true);
    const [hovered, setHovered] = useState(false);
    const [pointerActive, setPointerActive] = useState(false);
    const [nearViewport, setNearViewport] = useState(false);
    const [interactionPaused, setInteractionPaused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(true);

    const updatePosition = useCallback(() => {
        const track = trackRef.current;
        if (!track) return;
        const state = measureSlider(track);
        setCanScroll((current) => current === state.canScroll ? current : state.canScroll);
        setAtStart((current) => current === state.atStart ? current : state.atStart);
        setAtEnd((current) => current === state.atEnd ? current : state.atEnd);
        setRtl((current) => current === state.rtl ? current : state.rtl);
    }, []);

    const schedulePositionUpdate = useCallback(() => {
        if (positionFrameRef.current !== null) return;
        positionFrameRef.current = window.requestAnimationFrame(() => {
            positionFrameRef.current = null;
            updatePosition();
        });
    }, [updatePosition]);

    const scrollToSlide = useCallback(
        (index: number, behavior?: ScrollBehavior) => {
            const track = trackRef.current;
            if (!track || itemCount < 1) return;
            const slides = track.querySelectorAll<HTMLElement>("[data-product-slide]");
            const nextIndex = Math.max(0, Math.min(itemCount - 1, index));
            const slide = slides[nextIndex];
            if (!slide) return;

            const rtl = window.getComputedStyle(track).direction === "rtl";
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
        (direction: Direction, measuredState?: SliderState) => {
            const track = trackRef.current;
            if (!track) return;
            const state = measuredState ?? measureSlider(track);
            if (!state.canScroll) return;

            if (direction === "next") {
                if (!state.atEnd) {
                    scrollToSlide(Math.min(itemCount - 1, state.activeIndex + 1));
                }
            } else if (!state.atStart) {
                scrollToSlide(Math.max(0, state.activeIndex - 1));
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

        if (typeof IntersectionObserver === "undefined") return;

        const observer = new IntersectionObserver(
            ([entry]) => setNearViewport(Boolean(entry?.isIntersecting)),
            { rootMargin: "400px 0px" },
        );
        observer.observe(track);
        return () => observer.disconnect();
    }, [itemKey]);

    useEffect(() => {
        const track = trackRef.current;
        if (!track || (!nearViewport && typeof IntersectionObserver !== "undefined")) return;

        updatePosition();
        const resizeObserver = typeof ResizeObserver === "undefined"
            ? null
            : new ResizeObserver(schedulePositionUpdate);
        resizeObserver?.observe(track);
        window.addEventListener("resize", schedulePositionUpdate, { passive: true });
        return () => {
            resizeObserver?.disconnect();
            window.removeEventListener("resize", schedulePositionUpdate);
        };
    }, [itemCount, itemKey, nearViewport, schedulePositionUpdate, updatePosition]);

    useEffect(() => {
        if ((!nearViewport && typeof IntersectionObserver !== "undefined") || previousItemKeyRef.current === itemKey) return;
        previousItemKeyRef.current = itemKey;
        autoplayDirectionRef.current = "next";
        scrollToSlide(0, "instant");
        schedulePositionUpdate();
    }, [itemKey, nearViewport, schedulePositionUpdate, scrollToSlide]);

    useEffect(() => {
        if ((!nearViewport && typeof IntersectionObserver !== "undefined") || !canScroll || hovered || pointerActive || interactionPaused || reducedMotion) return;

        const timer = window.setInterval(() => {
            const track = trackRef.current;
            if (!track || document.visibilityState !== "visible") return;

            const state = measureSlider(track);
            if (autoplayDirectionRef.current === "next" && state.atEnd) {
                autoplayDirectionRef.current = "previous";
            } else if (autoplayDirectionRef.current === "previous" && state.atStart) {
                autoplayDirectionRef.current = "next";
            }
            moveRef.current(autoplayDirectionRef.current, state);
        }, 5000);
        return () => window.clearInterval(timer);
    }, [nearViewport, canScroll, hovered, pointerActive, interactionPaused, reducedMotion]);

    useEffect(
        () => () => {
            if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
            if (positionFrameRef.current !== null) {
                window.cancelAnimationFrame(positionFrameRef.current);
            }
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
            onPointerDown={() => {
                setPointerActive(true);
                pauseAfterInteraction();
            }}
            onPointerUp={() => {
                setPointerActive(false);
                pauseAfterInteraction();
            }}
            onPointerCancel={() => {
                setPointerActive(false);
                pauseAfterInteraction();
            }}
            onWheel={pauseAfterInteraction}
        >
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0 flex-1">{heading}</div>

                {itemCount > 1 ? (
                    <div role="group" className="flex shrink-0 items-center gap-2" aria-label={`کنترل ${label}`}>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => {
                                pauseAfterInteraction();
                                move("previous");
                            }}
                            disabled={!canScroll || atStart}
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
                            disabled={!canScroll || atEnd}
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
                onScroll={schedulePositionUpdate}
                aria-label={label}
                aria-roledescription="carousel"
                className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl border border-border bg-card [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
            >
                {children}
            </div>
        </div>
    );
}
