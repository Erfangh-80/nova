// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const flow = vi.hoisted(() => ({ mounts: 0, values: new Array<number>() }));
vi.mock("@number-flow/react", async () => {
    const React = await vi.importActual<typeof import("react")>("react");
    type MockFlowProps = {
        value: number;
        locales?: string;
        format?: { useGrouping?: boolean };
        animated?: boolean;
        respectMotionPreference?: boolean;
        transformTiming?: EffectTiming;
        "aria-label"?: string;
    };
    const MockNumberFlow = React.forwardRef<HTMLSpanElement, MockFlowProps>((props, forwardedRef) => {
        const hostRef = React.useRef<HTMLSpanElement>(null);
        React.useImperativeHandle(forwardedRef, () => {
            const host = hostRef.current;
            if (!host) throw new Error("NumberFlow host did not mount");
            return host;
        }, []);
        React.useEffect(() => {
            flow.mounts += 1;
            return () => { flow.mounts -= 1; };
        }, []);
        React.useEffect(() => {
            flow.values.push(props.value);
        }, [props.value]);
        React.useLayoutEffect(() => {
            const host = hostRef.current;
            if (!host) return;
            const shadowRoot = host.shadowRoot ?? host.attachShadow({ mode: "open" });
            shadowRoot.querySelector(".current")?.remove();
            const current = document.createElement("span");
            current.className = "current";
            for (const character of String(props.value)) {
                const digit = document.createElement("span");
                digit.className = "digit__num current-digit";
                digit.textContent = character;
                current.append(digit);
            }
            shadowRoot.append(current);
        }, [props.value]);
        return React.createElement("span", {
            ref: hostRef,
            "data-value": props.value,
            "data-locales": props.locales,
            "data-grouping": String(props.format?.useGrouping),
            "data-animated": String(props.animated),
            "data-respect-motion": String(props.respectMotionPreference),
            "aria-label": props["aria-label"],
        }, props.value.toLocaleString("fa-IR"));
    });
    MockNumberFlow.displayName = "MockNumberFlow";
    return { default: MockNumberFlow };
});

import { PersianNumberFlow } from "@/features/products/components/persian-number-flow";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let host: HTMLDivElement | undefined;
let root: Root | undefined;

async function settle() {
    await act(async () => new Promise(resolve => setTimeout(resolve, 0)));
}

afterEach(async () => {
    if (root) await act(async () => root!.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
    flow.mounts = 0;
    flow.values = [];
});

describe("Persian NumberFlow adapter", () => {
    it("passes changing numeric values to one persistent animated flow and localizes its animated digits", async () => {
        host = document.createElement("div");
        document.body.append(host);
        root = createRoot(host);
        await act(async () => root!.render(<PersianNumberFlow value={9} />));

        const flowNode = host.querySelector<HTMLSpanElement>("span[data-value]");
        expect(flowNode?.getAttribute("data-value")).toBe("9");
        expect(flowNode?.getAttribute("data-locales")).toBe("en-US");
        expect(flowNode?.getAttribute("data-grouping")).toBe("false");
        expect(flowNode?.getAttribute("data-animated")).toBe("true");
        expect(flowNode?.getAttribute("data-respect-motion")).toBe("true");
        expect(flowNode?.getAttribute("aria-label")).toBe("۹");
        const initialDigits = flowNode?.shadowRoot ? [...flowNode.shadowRoot.querySelectorAll(".current-digit")] : [];
        expect(initialDigits.map(digit => digit.textContent)).toEqual(["۹"]);

        await act(async () => root!.render(<PersianNumberFlow value={10} />));
        await settle();
        expect(host.querySelector("span[data-value]")).toBe(flowNode);
        expect(flowNode?.getAttribute("data-value")).toBe("10");
        expect(flowNode?.getAttribute("aria-label")).toBe("۱۰");
        const updatedDigits = flowNode?.shadowRoot ? [...flowNode.shadowRoot.querySelectorAll(".current-digit")] : [];
        expect(updatedDigits.map(digit => digit.textContent)).toEqual(["۱", "۰"]);
        expect(flow.mounts).toBe(1);
        expect(flow.values).toEqual([9, 10]);
    });
});
