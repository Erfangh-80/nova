import { z } from "zod";

const slugSchema = z
    .string()
    .trim()
    .min(1)
    .max(180)
    .regex(
        /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u,
        "Invalid slug",
    )
    .transform((value) => value.toLowerCase());

const priceSchema = z
    .union([z.string(), z.number()])
    .transform((value) => String(value).trim())
    .refine(
        (value) => /^\d{1,12}(?:\.\d{1,2})?$/.test(value),
        "Invalid price format",
    )
    .refine(
        (value) => Number(value) > 0,
        "Price must be greater than zero",
    );

const productFields = {
    name: z.string().trim().min(1).max(180),

    slug: slugSchema,

    description: z.string().trim().max(5000).optional(),

    price: priceSchema,

    stock: z
        .number()
        .int()
        .min(0)
        .max(2_147_483_647)
        .default(0),

    status: z
        .enum(["DRAFT", "PUBLISHED"])
        .default("DRAFT"),

    isActive: z.boolean().default(true),

    categoryId: z.string().uuid(),
};

export const createProductSchema = z
    .object(productFields)
    .strict();

export const updateProductSchema = z
    .object({
        name: productFields.name.optional(),

        slug: productFields.slug.optional(),

        description: productFields.description,

        price: productFields.price.optional(),

        stock: z
            .number()
            .int()
            .min(0)
            .max(2_147_483_647)
            .optional(),

        status: z
            .enum(["DRAFT", "PUBLISHED"])
            .optional(),

        isActive: z.boolean().optional(),

        categoryId: z.string().uuid().optional(),
    })
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one field is required",
        },
    );

const listPriceSchema = z
    .union([z.string(), z.number()])
    .transform((value) => String(value).trim())
    .refine((value) => /^\d{1,12}(?:\.\d{1,2})?$/.test(value), "Invalid price format");

function priceToCents(value: string): bigint {
    const [whole = "0", fraction = ""] = value.split(".");
    return BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
}

const categoryIdsQuerySchema = z
    .union([
        z.string().uuid(),
        z.array(z.string().uuid()).min(1).max(100),
    ])
    .transform((value) => (Array.isArray(value) ? value : [value]));

const productListFilters = {
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(100).optional(),
    // Keep categoryId for existing clients; categoryIds provides repeatable multi-select input.
    categoryId: z.string().uuid().optional(),
    categoryIds: categoryIdsQuerySchema.optional(),
    minPrice: listPriceSchema.optional(),
    maxPrice: listPriceSchema.optional(),
    includePriceBounds: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
    sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
};

function validatePriceRange(
    query: { minPrice?: string; maxPrice?: string },
    context: z.RefinementCtx,
) {
    if (
        query.minPrice !== undefined &&
        query.maxPrice !== undefined &&
        priceToCents(query.minPrice) > priceToCents(query.maxPrice)
    ) {
        context.addIssue({
            code: "custom",
            path: ["maxPrice"],
            message: "Maximum price must be greater than or equal to minimum price",
        });
    }
}

export const listProductsQuerySchema = z
    .object(productListFilters)
    .strict()
    .superRefine(validatePriceRange);

export const adminListProductsQuerySchema = z
    .object({
        ...productListFilters,
        status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
        isActive: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
    })
    .strict()
    .superRefine(validatePriceRange);

export type CreateProductInput = z.infer<
    typeof createProductSchema
>;

export type UpdateProductInput = z.infer<
    typeof updateProductSchema
>;

export type ListProductsQueryInput = z.infer<
    typeof listProductsQuerySchema
>;