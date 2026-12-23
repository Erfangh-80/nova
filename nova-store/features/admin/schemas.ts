import { z } from "zod";

const slugSchema = z
    .string({ error: "شناسه متنی الزامی است." })
    .trim()
    .min(1, "شناسه متنی الزامی است.")
    .max(180, "شناسه متنی حداکثر ۱۸۰ نویسه است.")
    .regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u, "از حروف، عدد و خط تیره بین بخش‌ها استفاده کنید.");

const productFields = {
    name: z.string().trim().min(1, "نام محصول الزامی است.").max(180, "نام محصول حداکثر ۱۸۰ نویسه است."),
    slug: slugSchema,
    description: z.string().trim().max(5000, "توضیحات حداکثر ۵۰۰۰ نویسه است."),
    price: z.string().trim()
        .regex(/^\d{1,12}(?:\.\d{1,2})?$/, "قیمت باید عدد مثبت با حداکثر دو رقم اعشار باشد.")
        .refine(value => Number(value) > 0, "قیمت باید بیشتر از صفر باشد."),
    stock: z.number({ error: "موجودی باید عدد باشد." }).int("موجودی باید عدد صحیح باشد.").min(0, "موجودی نمی‌تواند منفی باشد.").max(2147483647, "موجودی بیش از حد مجاز است."),
    categoryId: z.string().uuid("یک دسته‌بندی معتبر انتخاب کنید."),
    status: z.enum(["DRAFT", "PUBLISHED"], { error: "وضعیت انتشار معتبر نیست." }),
    isActive: z.boolean(),
};

/** Shared contract-shaped form schema used for both product create and edit. */
export const productFormSchema = z.object(productFields);
export type ProductFormValues = z.infer<typeof productFormSchema>;

export const categoryFormSchema = z.object({
    name: z.string().trim().min(1, "نام دسته‌بندی الزامی است.").max(180, "نام دسته‌بندی حداکثر ۱۸۰ نویسه است."),
    slug: slugSchema,
    description: z.string().trim().max(5000, "توضیحات حداکثر ۵۰۰۰ نویسه است."),
    parentId: z.union([z.literal(""), z.string().uuid("دسته‌بندی والد معتبر نیست.")]),
});
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const orderStatusFormSchema = z.object({
    orderId: z.string().uuid("شناسه سفارش باید UUID معتبر باشد."),
    status: z.enum(["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"], { error: "وضعیت سفارش معتبر نیست." }),
});
export type OrderStatusFormValues = z.infer<typeof orderStatusFormSchema>;
