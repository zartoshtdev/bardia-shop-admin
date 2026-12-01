import { z } from "zod";

export const brandIdSchema = z.uuid();

export const brandSchema = z.object({
  id: brandIdSchema,
  name: z.string(),
  created_at: z.iso.datetime(),
});

export const brandListSchema = z.array(brandSchema);

export const brandNameInputSchema = z
  .strictObject({
    name: z
      .string()
      .trim()
      .min(1, "نام برند الزامی است.")
      .max(100, "نام برند نباید بیشتر از ۱۰۰ کاراکتر باشد."),
  });

export const brandDeleteInputSchema = z
  .strictObject({
    reason: z
      .string()
      .trim()
      .min(1, "دلیل حذف الزامی است.")
      .max(1000, "دلیل حذف نباید بیشتر از ۱۰۰۰ کاراکتر باشد."),
  });

export const brandDeleteResultSchema = z.object({
  deleted: z.literal(true),
});

export type Brand = z.infer<typeof brandSchema>;

export type BrandNameInput = z.infer<
  typeof brandNameInputSchema
>;

export type BrandDeleteInput = z.infer<
  typeof brandDeleteInputSchema
>;