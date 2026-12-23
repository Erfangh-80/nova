import { z } from "zod";

export const imageIdempotencyKeySchema = z.string().uuid();
export const addProductImageMetadataSchema = z.object({
    altText: z.string().trim().max(500).nullable().optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
    isPrimary: z.enum(["true", "false"]).optional(),
}).strict();
export const updateProductImageSchema = z.object({
    altText: z.string().trim().max(500).nullable().optional(),
    sortOrder: z.number().int().min(0).optional(),
}).strict().refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided" });
export const reorderProductImagesSchema = z.object({
    imageIds: z.array(z.string().uuid()).max(100).refine((ids) => new Set(ids).size === ids.length, "Image IDs must be unique"),
}).strict();
