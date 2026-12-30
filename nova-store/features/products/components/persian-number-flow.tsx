"use client";

import NumberFlow, { type NumberFlowElement, type NumberFlowProps } from "@number-flow/react";
import { useLayoutEffect, useRef } from "react";

const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;
const transformTiming: EffectTiming = { duration: 180, easing: "ease-out" };

type PersianNumberFlowProps = Omit<
    NumberFlowProps,
    "value" | "locales" | "format" | "animated" | "respectMotionPreference" | "transformTiming"
> & {
    value: number;
};

// NumberFlow 0.6.2 parses each formatted digit with parseInt, which returns NaN for Persian numerals.
// Keep its numeric data in Latin digits, then localize the animated digit glyphs inside its shadow root.
function localizeDigits(shadowRoot: ShadowRoot) {
    shadowRoot.querySelectorAll<HTMLElement>(".digit__num").forEach((digit) => {
        const asciiDigit = digit.textContent;
        if (!asciiDigit || !/^[0-9]$/.test(asciiDigit)) return;
        const localizedDigit = persianDigits[Number(asciiDigit)];
        if (localizedDigit) digit.textContent = localizedDigit;
    });
}

export function PersianNumberFlow({ value, ...props }: PersianNumberFlowProps) {
    const flowRef = useRef<NumberFlowElement>(null);

    useLayoutEffect(() => {
        const shadowRoot = flowRef.current?.shadowRoot;
        if (!shadowRoot) return;

        localizeDigits(shadowRoot);
        const observer = new MutationObserver(() => localizeDigits(shadowRoot));
        observer.observe(shadowRoot, { childList: true, characterData: true, subtree: true });
        return () => observer.disconnect();
    }, []);

    return <NumberFlow
        {...props}
        ref={flowRef}
        value={value}
        locales="en-US"
        format={{ useGrouping: false }}
        aria-label={value.toLocaleString("fa-IR")}
        transformTiming={transformTiming}
        animated
        respectMotionPreference
    />;
}
