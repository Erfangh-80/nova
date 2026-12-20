import { describe, expect, it } from "vitest";

import {
    ApiError,
    SAFE_SERVER_ERROR_MESSAGE,
    normalizeApiError,
} from "@/lib/api/errors";

describe("normalizeApiError", () => {
    it("normalizes the generic error envelope with Zod flatten details", () => {
        const error = normalizeApiError({
            status: 400,
            payload: {
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid input",
                    details: {
                        formErrors: ["Form is invalid"],
                        fieldErrors: {
                            email: ["Invalid email address"],
                            password: ["Too short"],
                        },
                    },
                },
            },
        });

        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(400);
        expect(error.code).toBe("VALIDATION_ERROR");
        expect(error.message).toBe("Invalid input");
        expect(error.fieldErrors).toEqual({
            email: ["Invalid email address"],
            password: ["Too short"],
        });
        expect(error.formErrors).toEqual(["Form is invalid"]);
        expect(error.isValidationError).toBe(true);
    });

    it("normalizes field-errors-only details", () => {
        const error = normalizeApiError({
            status: 400,
            payload: {
                error: {
                    code: "VALIDATION_ERROR",
                    details: {
                        name: ["Too short"],
                    },
                },
            },
        });

        expect(error.code).toBe("VALIDATION_ERROR");
        expect(error.fieldErrors).toEqual({ name: ["Too short"] });
        expect(error.formErrors).toEqual([]);
        expect(error.message).toBe(
            "Please check the submitted fields and try again.",
        );
    });

    it("normalizes params/body validation details with prefixes", () => {
        const error = normalizeApiError({
            status: 400,
            payload: {
                error: {
                    code: "VALIDATION_ERROR",
                    details: {
                        params: {
                            formErrors: [],
                            fieldErrors: { productId: ["Invalid UUID"] },
                        },
                        body: {
                            formErrors: ["Body is invalid"],
                            fieldErrors: { quantity: ["Too small"] },
                        },
                    },
                },
            },
        });

        expect(error.fieldErrors).toEqual({
            "params.productId": ["Invalid UUID"],
            "body.quantity": ["Too small"],
        });
        expect(error.formErrors).toEqual(["body: Body is invalid"]);
    });

    it("normalizes the nonstandard PATCH /users/me validation envelope", () => {
        const error = normalizeApiError({
            status: 400,
            payload: {
                message: "Invalid profile data",
                errors: {
                    email: ["Invalid email address"],
                },
            },
        });

        expect(error.code).toBe("VALIDATION_ERROR");
        expect(error.message).toBe("Invalid profile data");
        expect(error.fieldErrors).toEqual({ email: ["Invalid email address"] });
        expect(error.isValidationError).toBe(true);
    });

    it("normalizes the PATCH /users/me conflict envelope", () => {
        const error = normalizeApiError({
            status: 409,
            payload: {
                message: "Email already exists",
                code: "EMAIL_ALREADY_EXISTS",
            },
        });

        expect(error.status).toBe(409);
        expect(error.code).toBe("EMAIL_ALREADY_EXISTS");
        expect(error.message).toBe("Email already exists");
        expect(error.isConflict).toBe(true);
    });

    it("normalizes code-only error envelopes", () => {
        const error = normalizeApiError({
            status: 401,
            payload: { error: { code: "UNAUTHORIZED" } },
        });

        expect(error.code).toBe("UNAUTHORIZED");
        expect(error.message).toBe("Authentication is required.");
        expect(error.isUnauthorized).toBe(true);
    });

    it("falls back for unknown JSON and non-JSON error bodies", () => {
        const notFound = normalizeApiError({
            status: 404,
            payload: { unexpected: true },
        });
        const badGateway = normalizeApiError({
            status: 502,
            payload: undefined,
        });

        expect(notFound.code).toBe("NOT_FOUND");
        expect(notFound.message).toBe("The requested resource was not found.");
        expect(badGateway.code).toBe("INTERNAL_SERVER_ERROR");
        expect(badGateway.message).toBe(SAFE_SERVER_ERROR_MESSAGE);
    });

    it("keeps helper flags for authorization, missing resources, and conflicts", () => {
        const forbidden = normalizeApiError({
            status: 403,
            payload: { error: { code: "FORBIDDEN" } },
        });
        const missing = normalizeApiError({ status: 404, payload: {} });
        const conflict = normalizeApiError({
            status: 409,
            payload: { error: { code: "CONFLICT" } },
        });

        expect(forbidden.isForbidden).toBe(true);
        expect(missing.isNotFound).toBe(true);
        expect(conflict.isConflict).toBe(true);
    });
});
