import { z } from "zod";

export const categoryIdSchema = z.uuid();

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "نام دسته‌بندی الزامی است.")
  .max(100, "نام دسته‌بندی نباید بیشتر از ۱۰۰ کاراکتر باشد.");

const categoryPositionSchema = z
  .number()
  .int("ترتیب نمایش باید عدد صحیح باشد.")
  .min(0, "ترتیب نمایش نمی‌تواند منفی باشد.")
  .max(10_000, "ترتیب نمایش نباید بیشتر از ۱۰۰۰۰ باشد.");

export const categorySchema = z.strictObject({
  id: categoryIdSchema,
  parent_id: categoryIdSchema.nullable(),
  name: z.string().min(1).max(100),
  position: categoryPositionSchema,
  created_at: z.iso.datetime({
    offset: true,
  }),
});

export const categoryListSchema = z.array(categorySchema);

export const categoryInputSchema = z.strictObject({
  name: categoryNameSchema,
  parent_id: categoryIdSchema.nullable(),
  position: categoryPositionSchema,
});

export const categoryDeleteInputSchema = z.strictObject({
  reason: z
    .string()
    .trim()
    .min(1, "دلیل حذف الزامی است.")
    .max(1000, "دلیل حذف نباید بیشتر از ۱۰۰۰ کاراکتر باشد."),
});

export const categoryDeleteResultSchema = z.strictObject({
  deleted: z.literal(true),
});

export type Category = z.infer<typeof categorySchema>;

export type CategoryInput = z.infer<
  typeof categoryInputSchema
>;

export type CategoryDeleteInput = z.infer<
  typeof categoryDeleteInputSchema
>;