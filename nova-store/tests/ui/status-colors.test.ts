import { describe, expect, it } from "vitest";
import { orderStatusClass } from "@/features/orders/order-status";
import { productAvailabilityColor, productPublicationColor, statusColor } from "@/features/orders/status-colors";

describe("semantic status color mapping", () => {
    it("maps pending and processing to yellow, successful order stages to green, and cancellation to red", () => {
        expect(orderStatusClass.PENDING).toBe(statusColor.pending);
        expect(orderStatusClass.PROCESSING).toBe(statusColor.pending);
        expect(orderStatusClass.CONFIRMED).toBe(statusColor.success);
        expect(orderStatusClass.SHIPPED).toBe(statusColor.success);
        expect(orderStatusClass.DELIVERED).toBe(statusColor.success);
        expect(orderStatusClass.CANCELLED).toBe(statusColor.error);
        expect(statusColor.pending).toContain("amber");
        expect(statusColor.success).toContain("emerald");
        expect(statusColor.error).toContain("rose");
    });

    it("uses green for available products, red for unavailable products, and semantic admin publication status colors", () => {
        expect(productAvailabilityColor.available).toBe(statusColor.success);
        expect(productAvailabilityColor.unavailable).toBe(statusColor.error);
        expect(productPublicationColor("PUBLISHED", true)).toBe(statusColor.success);
        expect(productPublicationColor("DRAFT", true)).toBe(statusColor.pending);
        expect(productPublicationColor("PUBLISHED", false)).toBe(statusColor.error);
    });
});
