"use client";

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useScrollSnapControls } from "@/components/hooks/use-scroll-snap-controls";

type Props = {
    children: ReactNode;
    itemCount: number;
    itemKey: string;
};

export function CategorySlider({ children, itemCount, itemKey }: Props) {
    const { trackRef, canScroll, atStart, atEnd, rtl, move } = useScrollSnapControls({
        itemCount,
        itemKey,
        itemSelector: "[data-category-index]",
    });

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-end gap-2" role="group" aria-label="کنترل دسته‌بندی‌های فروشگاه">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 rounded-xl bg-card"
                    aria-label="دسته‌بندی‌های قبلی"
                    disabled={!canScroll || atStart}
                    onClick={() => move("previous")}
                >
                    {rtl ? <ArrowRight aria-hidden="true" className="size-4" /> : <ArrowLeft aria-hidden="true" className="size-4" />}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 rounded-xl bg-card"
                    aria-label="دسته‌بندی‌های بعدی"
                    disabled={!canScroll || atEnd}
                    onClick={() => move("next")}
                >
                    {rtl ? <ArrowLeft aria-hidden="true" className="size-4" /> : <ArrowRight aria-hidden="true" className="size-4" />}
                </Button>
            </div>

            <div
                ref={trackRef}
                role="region"
                aria-label="دسته‌بندی‌های فروشگاه"
                aria-roledescription="carousel"
                className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
            >
                {children}
            </div>
        </div>
    );
}
