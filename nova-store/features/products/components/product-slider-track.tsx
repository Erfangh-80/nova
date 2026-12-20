"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

type Props = {
    children: ReactNode;
    itemCount: number;
    heading: ReactNode;
    label: string;
};

export function ProductSliderTrack({ children, itemCount, heading, label }: Props) {
    const trackRef = useRef<HTMLDivElement>(null);
    const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [interactionPaused, setInteractionPaused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(true);

    const scrollToSlide = useCallback(
        (index: number) => {
            const track = trackRef.current;
            if (!track || itemCount < 1) return;

            const slides = track.querySelectorAll<HTMLElement>("[data-product-slide]");
            const nextIndex = (index + itemCount) % itemCount;
            const slide = slides[nextIndex];
            if (!slide) return;

            setActiveIndex(nextIndex);
            slide.scrollIntoView({
                behavior: reducedMotion ? "instant" : "smooth",
                block: "nearest",
                inline: "start",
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

    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReducedMotion(media.matches);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    useEffect(() => {
        if (itemCount < 2 || hovered || focused || interactionPaused || reducedMotion) return;

        const timer = setInterval(() => {
            scrollToSlide(activeIndex + 1);
        }, 5000);
        return () => clearInterval(timer);
    }, [activeIndex, focused, hovered, interactionPaused, itemCount, reducedMotion, scrollToSlide]);

    useEffect(
        () => () => {
            if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        },
        [],
    );

    function updateActiveIndex() {
        const track = trackRef.current;
        if (!track) return;

        const slides = Array.from(
            track.querySelectorAll<HTMLElement>("[data-product-slide]"),
        );
        const trackCenter = track.getBoundingClientRect().left + track.clientWidth / 2;
        let closestIndex = 0;
        let closestDistance = Number.POSITIVE_INFINITY;

        slides.forEach((slide, index) => {
            const rect = slide.getBoundingClientRect();
            const distance = Math.abs(rect.left + rect.width / 2 - trackCenter);
            if (distance < closestDistance) {
                closestDistance = distance;
                closestIndex = index;
            }
        });
        setActiveIndex((current) => current === closestIndex ? current : closestIndex);
    }

    return (
        <div
            className="space-y-4"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocusCapture={() => setFocused(true)}
            onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setFocused(false);
                }
            }}
            onPointerDown={pauseAfterInteraction}
            onPointerUp={pauseAfterInteraction}
            onPointerCancel={pauseAfterInteraction}
        >
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0 flex-1">{heading}</div>

                {itemCount > 0 ? (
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
                                scrollToSlide(activeIndex - 1);
                            }}
                            aria-label={`${label} قبلی`}
                            className="size-9 rounded-xl bg-card"
                        >
                            <ArrowRight aria-hidden="true" className="size-4" />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => {
                                pauseAfterInteraction();
                                scrollToSlide(activeIndex + 1);
                            }}
                            aria-label={`${label} بعدی`}
                            className="size-9 rounded-xl bg-card"
                        >
                            <ArrowLeft aria-hidden="true" className="size-4" />
                        </Button>
                    </div>
                ) : null}
            </div>

            <div
                ref={trackRef}
                onScroll={updateActiveIndex}
                aria-label={label}
                className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl border border-border bg-card shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {children}
            </div>
        </div>
    );
}
