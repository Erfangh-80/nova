import { afterEach, describe, expect, it } from "vitest";
import sharp from "sharp";
import { processProductImage, ProductImageValidationError } from "../../../../src/modules/product-image/application/services/process-product-image.js";

const oldValues = new Map<string, string | undefined>();
function setLimit(name: string, value: string) { if (!oldValues.has(name)) oldValues.set(name, process.env[name]); process.env[name] = value; }
afterEach(() => { for (const [name, value] of oldValues) { if (value === undefined) delete process.env[name]; else process.env[name] = value; } oldValues.clear(); });
async function png(width = 4, height = 3) { return sharp({ create: { width, height, channels: 3, background: "#e92323" } }).png().toBuffer(); }

describe("processProductImage", () => {
    it("decodes valid image content and normalizes it to WebP", async () => {
        const result = await processProductImage(await png(), "image/png");
        expect(result.mimeType).toBe("image/webp");
        expect(result.width).toBe(4);
        expect(result.height).toBe(3);
        expect(result.bytes.subarray(8, 12).toString()).toBe("WEBP");
    });
    it("rejects unsupported content types", async () => {
        await expect(processProductImage(Buffer.from("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"4\" height=\"4\"><rect width=\"4\" height=\"4\" fill=\"red\"/></svg>"), "image/svg+xml")).rejects.toMatchObject({ code: "UNSUPPORTED_IMAGE_TYPE" });
    });
    it("rejects mismatched declared and detected MIME types", async () => {
        await expect(processProductImage(await png(), "image/jpeg")).rejects.toMatchObject({ code: "UNSUPPORTED_IMAGE_TYPE" });
    });
    it("rejects malformed data", async () => {
        await expect(processProductImage(Buffer.from("not an image"), "image/png")).rejects.toBeInstanceOf(ProductImageValidationError);
    });
    it("rejects files exceeding the configured byte limit", async () => {
        setLimit("PRODUCT_IMAGE_MAX_BYTES", "10");
        await expect(processProductImage(await png(), "image/png")).rejects.toMatchObject({ code: "IMAGE_TOO_LARGE" });
    });
    it("rejects images exceeding configured dimensions", async () => {
        setLimit("PRODUCT_IMAGE_MAX_WIDTH", "2");
        await expect(processProductImage(await png(), "image/png")).rejects.toMatchObject({ code: "IMAGE_DIMENSIONS_EXCEEDED" });
    });
});
