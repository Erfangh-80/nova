import { z } from "zod";

const optionalTitle = z.string().trim().min(1).max(100).nullable().optional();
const latitudeSchema = z.number().min(-90).max(90).nullable().optional();
const longitudeSchema = z.number().min(-180).max(180).nullable().optional();

function validateCoordinatePair(
    data: { latitude?: number | null; longitude?: number | null },
    context: z.RefinementCtx,
) {
    const hasLatitude = data.latitude !== undefined;
    const hasLongitude = data.longitude !== undefined;

    if (hasLatitude !== hasLongitude) {
        context.addIssue({
            code: "custom",
            message: "Latitude and longitude must be provided together.",
            path: hasLatitude ? ["longitude"] : ["latitude"],
        });
        return;
    }

    if (hasLatitude && (data.latitude === null) !== (data.longitude === null)) {
        context.addIssue({
            code: "custom",
            message: "Latitude and longitude must both be numbers or both be null.",
            path: [data.latitude === null ? "longitude" : "latitude"],
        });
    }
}

const addressFields = {
    title: optionalTitle,
    receiverName: z.string().trim().min(2).max(150),
    receiverPhone: z.string().regex(/^09\d{9}$/),
    province: z.string().trim().min(1).max(100),
    city: z.string().trim().min(1).max(100),
    address: z.string().trim().min(5).max(1000),
    postalCode: z.string().regex(/^\d{10}$/),
    unit: z.string().trim().max(30).nullable().optional(),
    plaque: z.string().trim().max(30).nullable().optional(),
    isDefault: z.boolean().optional(),
    latitude: latitudeSchema,
    longitude: longitudeSchema,
};

export const createAddressSchema = z.object({
    ...addressFields,
}).strict().superRefine(validateCoordinatePair);

export const updateAddressSchema = z.object({
    title: optionalTitle,
    receiverName: z.string().trim().min(2).max(150).optional(),
    receiverPhone: z.string().regex(/^09\d{9}$/).optional(),
    province: z.string().trim().min(1).max(100).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    address: z.string().trim().min(5).max(1000).optional(),
    postalCode: z.string().regex(/^\d{10}$/).optional(),
    unit: z.string().trim().max(30).nullable().optional(),
    plaque: z.string().trim().max(30).nullable().optional(),
    latitude: latitudeSchema,
    longitude: longitudeSchema,
}).strict()
    .superRefine(validateCoordinatePair)
    .refine(
        (data) => Object.keys(data).length > 0,
        { message: "At least one field is required" },
    );
