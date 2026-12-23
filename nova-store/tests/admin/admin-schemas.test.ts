import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { applyApiFieldErrors, getAdminSubmissionError } from "@/features/admin/form-errors";
import { categoryFormSchema, orderStatusFormSchema, productFormSchema, type OrderStatusFormValues } from "@/features/admin/schemas";
import type { UseFormSetError } from "react-hook-form";

const categoryId = "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e";
const productValues = { name: "  صفحه‌کلید  ", slug: "keyboard-mechanical", description: "", price: "1250000.50", stock: 0, categoryId, status: "DRAFT" as const, isActive: true };

describe("admin form schemas", () => {
    it("accepts supported product data and optional blank description, while trimming strings", () => {
        expect(productFormSchema.parse(productValues)).toMatchObject({ name: "صفحه‌کلید", description: "", stock: 0 });
    });

    it("rejects missing required product data, invalid slug, non-positive price, and fractional stock", () => {
        expect(productFormSchema.safeParse({ ...productValues, name: "  " }).success).toBe(false);
        expect(productFormSchema.safeParse({ ...productValues, slug: "two--hyphens" }).success).toBe(false);
        expect(productFormSchema.safeParse({ ...productValues, price: "0" }).success).toBe(false);
        expect(productFormSchema.safeParse({ ...productValues, stock: 1.5 }).success).toBe(false);
        expect(productFormSchema.safeParse({ ...productValues, categoryId: "not-uuid" }).success).toBe(false);
    });

    it("allows optional category description and parent, but validates a provided parent UUID", () => {
        expect(categoryFormSchema.parse({ name: "دسته", slug: "category", description: "", parentId: "" })).toMatchObject({ parentId: "" });
        expect(categoryFormSchema.safeParse({ name: "دسته", slug: "category", description: "", parentId: "bad-id" }).success).toBe(false);
    });

    it("allows only documented forward order statuses and requires a UUID order id", () => {
        expect(orderStatusFormSchema.safeParse({ orderId: categoryId, status: "CONFIRMED" }).success).toBe(true);
        expect(orderStatusFormSchema.safeParse({ orderId: "not-id", status: "CANCELLED" }).success).toBe(false);
    });

    it("maps backend field errors onto form fields and uses the API submission message", () => {
        const setError = vi.fn() as unknown as UseFormSetError<OrderStatusFormValues>;
        const error = new ApiError({ status: 400, code: "VALIDATION_ERROR", message: "Invalid data", fieldErrors: { "body.status": ["Transition is not allowed"] } });
        expect(applyApiFieldErrors(error, setError)).toBe(true);
        expect(setError).toHaveBeenCalledWith("status", { type: "server", message: "Transition is not allowed" });
        expect(getAdminSubmissionError(new ApiError({ status: 409, code: "INVALID_STATUS_TRANSITION", message: "Invalid status transition" }))).toBe("Invalid status transition");
    });
});
