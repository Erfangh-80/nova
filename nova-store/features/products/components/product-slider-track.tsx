"use client";

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useScrollSnapControls } from "@/components/hooks/use-scroll-snap-controls";

type Props = {
    children: ReactNode;
    itemCount: number;
    itemKey: string;
    heading: ReactNode;
    label: string;
};

export function ProductSliderTrack({ children, itemCount, itemKey, heading, label }: Props) {
    const { trackRef, canScroll, atStart, atEnd, rtl, move } = useScrollSnapControls({
        itemCount,
        itemKey,
        itemSelector: "[data-product-slide]",
    });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0 flex-1">{heading}</div>

                {itemCount > 1 ? (
                    <div role="group" className="flex shrink-0 items-center gap-2" aria-label={`کنترل ${label}`}>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => move("previous")}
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
                            onClick={() => move("next")}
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
                aria-label={label}
                aria-roledescription="carousel"
                className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl border border-border bg-card [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
            >
                {children}
            </div>
        </div>
    );
}
