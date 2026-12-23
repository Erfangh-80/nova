import { describe, expect, it } from "vitest";
import { formatAdminPrice } from "@/features/admin/formatters";

describe("admin price formatting", () => {
    it("adds Persian thousands separators and the existing toman unit without scaling the value", () => {
        const formattedNumber = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(1250000.5);
        expect(formatAdminPrice("1250000.5")).toBe(`${formattedNumber} تومان`);
    });

    it("does not show invalid monetary input as a fabricated amount", () => {
        expect(formatAdminPrice("not-a-price")).toBe("—");
    });
});
