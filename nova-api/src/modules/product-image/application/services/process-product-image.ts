import sharp from "sharp";

export class ProductImageValidationError extends Error {
    constructor(
        public readonly code:
            | "IMAGE_TOO_LARGE"
            | "UNSUPPORTED_IMAGE_TYPE"
            | "INVALID_IMAGE"
            | "IMAGE_DIMENSIONS_EXCEEDED",
        message: string,
    ) {
        super(message);
        this.name = "ProductImageValidationError";
    }
}

export interface ProcessedProductImage {
    bytes: Buffer;
    width: number;
    height: number;
    mimeType: "image/webp";
}

function positiveIntegerEnv(name: string, fallback: number): number {
    const value = process.env[name];
    if (value === undefined || value.trim() === "") return fallback;
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
        throw new Error(`${name} must be a positive integer`);
    }
    return parsed;
}

export function getProductImageLimits() {
    return {
        maxBytes: positiveIntegerEnv("PRODUCT_IMAGE_MAX_BYTES", 8 * 1024 * 1024),
        maxWidth: positiveIntegerEnv("PRODUCT_IMAGE_MAX_WIDTH", 8000),
        maxHeight: positiveIntegerEnv("PRODUCT_IMAGE_MAX_HEIGHT", 8000),
        maxPixels: positiveIntegerEnv("PRODUCT_IMAGE_MAX_PIXELS", 40_000_000),
        maxFiles: positiveIntegerEnv("PRODUCT_IMAGE_MAX_FILES", 10),
    };
}

const MIME_BY_FORMAT: Record<string, string> = {
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
};

export async function processProductImage(
    source: Buffer,
    claimedMimeType: string,
): Promise<ProcessedProductImage> {
    const limits = getProductImageLimits();
    if (!source.length || source.length > limits.maxBytes) {
        throw new ProductImageValidationError(
            "IMAGE_TOO_LARGE",
            `Image must be between 1 and ${limits.maxBytes} bytes.`,
        );
    }

    try {
        const image = sharp(source, {
            failOn: "error",
            limitInputPixels: limits.maxPixels,
            animated: false,
        });
        const metadata = await image.metadata();
        const actualMimeType = metadata.format ? MIME_BY_FORMAT[metadata.format] : undefined;
        if (!actualMimeType || claimedMimeType.toLowerCase() !== actualMimeType) {
            throw new ProductImageValidationError(
                "UNSUPPORTED_IMAGE_TYPE",
                "Only valid JPEG, PNG, and WebP images are supported; declared MIME type must match file content.",
            );
        }

        const { width, height } = metadata;
        if (!width || !height || width > limits.maxWidth || height > limits.maxHeight || width * height > limits.maxPixels) {
            throw new ProductImageValidationError(
                "IMAGE_DIMENSIONS_EXCEEDED",
                `Image dimensions must not exceed ${limits.maxWidth}×${limits.maxHeight} or ${limits.maxPixels} pixels.`,
            );
        }

        const { data, info } = await image.rotate().webp({ quality: 84, effort: 4 }).toBuffer({ resolveWithObject: true });
        if (data.length > limits.maxBytes) {
            throw new ProductImageValidationError("IMAGE_TOO_LARGE", `Normalized image exceeds ${limits.maxBytes} bytes.`);
        }
        if (!info.width || !info.height) {
            throw new ProductImageValidationError("INVALID_IMAGE", "Image could not be decoded.");
        }
        return { bytes: data, width: info.width, height: info.height, mimeType: "image/webp" };
    } catch (error) {
        if (error instanceof ProductImageValidationError) throw error;
        throw new ProductImageValidationError("INVALID_IMAGE", "Image file is malformed or could not be decoded.");
    }
}
