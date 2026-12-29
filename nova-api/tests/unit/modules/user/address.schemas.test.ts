import { describe, expect, it } from "vitest";

import { createAddressSchema, updateAddressSchema } from "../../../../src/modules/user/interface/http/address.schemas.js";

const validAddress = {
    receiverName: "Recipient Name",
    receiverPhone: "09123456789",
    province: "Hamedan",
    city: "Hamedan",
    address: "Main Street, Building 10",
    postalCode: "1234567890",
};

describe("address request schemas", () => {
    it("accepts an address without an optional title or map coordinates", () => {
        expect(createAddressSchema.safeParse(validAddress).success).toBe(true);
    });

    it("requires the recipient name even when the title is optional", () => {
        const withoutRecipient = { ...validAddress };
        delete (withoutRecipient as { receiverName?: string }).receiverName;
        expect(createAddressSchema.safeParse(withoutRecipient).success).toBe(false);
    });

    it("accepts an optional title and a valid coordinate pair", () => {
        expect(createAddressSchema.safeParse({
            ...validAddress,
            title: "Home",
            latitude: 35.6812,
            longitude: 51.389,
        }).success).toBe(true);
    });

    it.each([
        { latitude: 35 },
        { longitude: 51 },
        { latitude: null, longitude: 51 },
        { latitude: 35, longitude: null },
        { latitude: -90.01, longitude: 0 },
        { latitude: 0, longitude: 180.01 },
    ])("rejects incomplete, mismatched, or out-of-range coordinate pairs: %o", coordinates => {
        expect(createAddressSchema.safeParse({ ...validAddress, ...coordinates }).success).toBe(false);
    });

    it("accepts a null pair when explicitly clearing an existing map point", () => {
        expect(updateAddressSchema.safeParse({ latitude: null, longitude: null }).success).toBe(true);
    });

    it("accepts updates that omit coordinates so existing saved values are preserved", () => {
        expect(updateAddressSchema.safeParse({ title: "Work" }).success).toBe(true);
    });

    it("rejects updates with only one coordinate", () => {
        expect(updateAddressSchema.safeParse({ latitude: 35.6812 }).success).toBe(false);
    });
});
