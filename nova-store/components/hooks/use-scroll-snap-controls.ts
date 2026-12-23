"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Direction = "previous" | "next";

type ScrollState = {
    canScroll: boolean;
    atStart: boolean;
    atEnd: boolean;
    rtl: boolean;
};

const initialState: ScrollState = {
    canScroll: false,
    atStart: true,
    atEnd: false,
    rtl: true,
};

export function useScrollSnapControls({
    itemCount,
    itemKey,
    itemSelector,
}: {
    itemCount: number;
    itemKey: string | number;
    itemSelector: string;
}) {
    const trackRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<number | null>(null);
    const refreshSizeRef = useRef(false);
    const maxScrollRef = useRef(0);
    const directionRef = useRef(true);
    const [state, setState] = useState(initialState);

    const updatePosition = useCallback((refreshSize = false) => {
        const track = trackRef.current;
        if (!track) return;

        if (refreshSize) {
            maxScrollRef.current = Math.max(0, track.scrollWidth - track.clientWidth);
        }
        const maxScroll = maxScrollRef.current;
        const scrollOffset = directionRef.current ? -track.scrollLeft : track.scrollLeft;
        const nextState: ScrollState = {
            canScroll: itemCount > 1 && maxScroll > 1,
            atStart: scrollOffset <= 1,
            atEnd: scrollOffset >= maxScroll - 1,
            rtl: directionRef.current,
        };

        setState((current) =>
            current.canScroll === nextState.canScroll &&
            current.atStart === nextState.atStart &&
            current.atEnd === nextState.atEnd &&
            current.rtl === nextState.rtl
                ? current
                : nextState,
        );
    }, [itemCount]);

    const schedulePositionUpdate = useCallback((refreshSize = false) => {
        refreshSizeRef.current ||= refreshSize;
        if (frameRef.current !== null) return;
        frameRef.current = window.requestAnimationFrame(() => {
            frameRef.current = null;
            const shouldRefreshSize = refreshSizeRef.current;
            refreshSizeRef.current = false;
            updatePosition(shouldRefreshSize);
        });
    }, [updatePosition]);

    const move = useCallback((direction: Direction) => {
        const track = trackRef.current;
        const slide = track?.querySelector<HTMLElement>(itemSelector);
        if (!track || !slide) return;

        const step = slide.offsetWidth;
        if (step === 0) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const directionSign = direction === "next" ? 1 : -1;
        track.scrollBy({
            left: directionSign * (directionRef.current ? -step : step),
            top: 0,
            behavior: reducedMotion ? "instant" : "smooth",
        });
    }, [itemSelector]);

    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;

        directionRef.current = window.getComputedStyle(track).direction === "rtl";
        track.scrollTo({ left: 0, top: 0, behavior: "instant" });
        updatePosition(true);

        const handleScroll = () => schedulePositionUpdate();
        const handleResize = () => schedulePositionUpdate(true);
        track.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleResize, { passive: true });

        return () => {
            track.removeEventListener("scroll", handleScroll);
            window.removeEventListener("resize", handleResize);
            if (frameRef.current !== null) {
                window.cancelAnimationFrame(frameRef.current);
                frameRef.current = null;
            }
        };
    }, [itemCount, itemKey, schedulePositionUpdate, updatePosition]);

    return { trackRef, ...state, move };
}
