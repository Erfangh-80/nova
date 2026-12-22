"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];
type Direction = "next" | "previous";

function getAlignedIndex(track: HTMLDivElement): { index: number; rtl: boolean } {
    const slides = track.querySelectorAll<HTMLElement>("[data-category-index]");
    const rtl = window.getComputedStyle(track).direction === "rtl";
    const trackRect = track.getBoundingClientRect();
    if (slides.length === 0) return { index: 0, rtl };

    const target = rtl ? trackRect.right : trackRect.left;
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
    let index = candidates[0]!;
    let smallestDistance = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
        const rect = slides[candidate]!.getBoundingClientRect();
        const distance = Math.abs((rtl ? rect.right : rect.left) - target);
        if (distance < smallestDistance) {
            smallestDistance = distance;
            index = candidate;
        }
    }

    return { index, rtl };
}

function scrollToIndex(track: HTMLDivElement, index: number, behavior: ScrollBehavior) {
    const slides = track.querySelectorAll<HTMLElement>("[data-category-index]");
    const slide = slides[index];
    if (!slide) return;

    const rtl = window.getComputedStyle(track).direction === "rtl";
    const trackRect = track.getBoundingClientRect();
    const slideRect = slide.getBoundingClientRect();
    const delta = rtl ? slideRect.right - trackRect.right : slideRect.left - trackRect.left;
    if (Math.abs(delta) < 1) return;

    track.scrollBy({ left: delta, top: 0, behavior });
}

export function CategoryInfiniteSlider({ categories }: { categories: Category[] }) {
    const trackRef = useRef<HTMLDivElement>(null);
    const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [hovered, setHovered] = useState(false);
    const [pointerActive, setPointerActive] = useState(false);
    const [interactionPaused, setInteractionPaused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(true);
    const [rtl, setRtl] = useState(true);
    const copySize = categories.length;

    const normalizeLoopPosition = useCallback(() => {
        const track = trackRef.current;
        if (!track || copySize === 0) return;

        const { index, rtl: currentDirection } = getAlignedIndex(track);
        setRtl(currentDirection);
        const normalizedIndex = index < copySize
            ? copySize + index
            : index >= copySize * 2
                ? index - copySize
                : index;

        if (normalizedIndex !== index) {
            scrollToIndex(track, normalizedIndex, "instant");
        }
    }, [copySize]);

    const scheduleLoopNormalization = useCallback(() => {
        if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
        settleTimerRef.current = setTimeout(normalizeLoopPosition, 140);
    }, [normalizeLoopPosition]);

    const pauseAfterInteraction = useCallback(() => {
        setInteractionPaused(true);
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = setTimeout(() => {
            setInteractionPaused(false);
            resumeTimerRef.current = null;
        }, 5000);
    }, []);

    const moveOneCategory = useCallback((direction: Direction) => {
        const track = trackRef.current;
        if (!track || copySize < 2) return;
        const { index, rtl: currentDirection } = getAlignedIndex(track);
        setRtl(currentDirection);
        scrollToIndex(track, index + (direction === "next" ? 1 : -1), reducedMotion ? "instant" : "smooth");
        scheduleLoopNormalization();
    }, [copySize, reducedMotion, scheduleLoopNormalization]);

    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReducedMotion(media.matches);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    useEffect(() => {
        const track = trackRef.current;
        if (!track || copySize < 5) return;
        scrollToIndex(track, copySize, "instant");
        setRtl(window.getComputedStyle(track).direction === "rtl");
        const resizeObserver = new ResizeObserver(() => {
            if (!trackRef.current) return;
            scrollToIndex(trackRef.current, copySize, "instant");
        });
        resizeObserver.observe(track);
        return () => resizeObserver.disconnect();
    }, [categories, copySize]);

    useEffect(() => {
        if (copySize < 5 || hovered || pointerActive || interactionPaused || reducedMotion) return;
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") moveOneCategory("next");
        }, 5000);
        return () => window.clearInterval(timer);
    }, [copySize, hovered, pointerActive, interactionPaused, moveOneCategory, reducedMotion]);

    useEffect(() => () => {
        if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    }, []);

    return (
        <div
            className="space-y-3"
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
            <div className="flex items-center justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 rounded-xl bg-card"
                    aria-label="دسته‌بندی‌های قبلی"
                    onClick={() => {
                        pauseAfterInteraction();
                        moveOneCategory("previous");
                    }}
                >
                    {rtl ? <ArrowRight aria-hidden="true" className="size-4" /> : <ArrowLeft aria-hidden="true" className="size-4" />}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 rounded-xl bg-card"
                    aria-label="دسته‌بندی‌های بعدی"
                    onClick={() => {
                        pauseAfterInteraction();
                        moveOneCategory("next");
                    }}
                >
                    {rtl ? <ArrowLeft aria-hidden="true" className="size-4" /> : <ArrowRight aria-hidden="true" className="size-4" />}
                </Button>
            </div>

            <div
                ref={trackRef}
                role="region"
                aria-label="دسته‌بندی‌های فروشگاه"
                aria-roledescription="carousel"
                onScroll={scheduleLoopNormalization}
                className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
            >
                {[0, 1, 2].map((copy) => (
                    <div
                        key={`category-copy-${copy}`}
                        aria-hidden={copy !== 1}
                        className="contents"
                    >
                        {categories.map((category, index) => (
                            <Link
                                key={`${copy}-${category.id}`}
                                href={`/products?categoryId=${encodeURIComponent(category.id)}`}
                                data-category-index={copy * copySize + index}
                                tabIndex={copy === 1 ? 0 : -1}
                                className="group flex min-h-36 w-[82%] shrink-0 snap-start flex-col justify-between border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-primary/[0.025] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:w-[45%] sm:p-5 lg:w-[30%] xl:w-1/4"
                            >
                                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                    <span className="text-sm font-black">{category.name.slice(0, 1)}</span>
                                </span>
                                <span className="mt-4">
                                    <span className="block line-clamp-2 text-sm font-bold leading-6">{category.name}</span>
                                    <span className="mt-1 block line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">
                                        {category.description || "مشاهدهٔ محصولات این دسته"}
                                    </span>
                                </span>
                                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                                    مرور محصولات
                                    <ArrowLeft aria-hidden="true" className="size-3.5 transition-transform group-hover:-translate-x-1" />
                                </span>
                            </Link>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
