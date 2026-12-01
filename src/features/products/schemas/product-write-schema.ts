import { z } from "zod";

import {
  productAttributeValuesSchema,
  productStatusSchema,
} from "./product-schema";

const uuidSchema = z.uuid();

const moneyPattern = /^(0|[1-9][0-9]{0,11})$/;

const moneySchema = z
  .string()
  .regex(
    moneyPattern,
    "مبلغ باید رشته عددی صحیح و معتبر به تومان باشد.",
  );

const dateTimeSchema = z.iso
  .datetime({ offset: true })
  .nullable();

export const productImagesInputSchema = z
  .array(uuidSchema)
  .max(20, "حداکثر ۲۰ تصویر مجاز است.")
  .refine(
    (images) =>
      new Set(images.map((id) => id.toLowerCase()))
        .size === images.length,
    "شناسه تصاویر نباید تکراری باشد.",
  );

const attributeValuesInputSchema =
  productAttributeValuesSchema.refine(
    (values) => Object.keys(values).length <= 60,
    "حداکثر ۶۰ ویژگی مجاز است.",
  );

export const productCreateVariantSchema = z
  .strictObject({
    sku: z.string().trim().min(1).max(64),

    options: attributeValuesInputSchema,

    price_toman: moneySchema,

    discount_price_toman: moneySchema.nullable(),

    discount_start: dateTimeSchema,

    discount_end: dateTimeSchema,

    images: productImagesInputSchema,

    active: z.boolean(),

    low_stock_threshold: z
      .number()
      .int()
      .min(0)
      .max(1_000_000)
      .nullable(),
  })
  .superRefine((variant, context) => {
    const {
      price_toman,
      discount_price_toman,
      discount_start,
      discount_end,
    } = variant;

    if (discount_price_toman === null) {
      if (
        discount_start !== null ||
        discount_end !== null
      ) {
        context.addIssue({
          code: "custom",
          path: ["discount_price_toman"],
          message:
            "برای حذف تخفیف، قیمت و هر دو تاریخ باید خالی باشند.",
        });
      }

      return;
    }

    if (
      discount_start === null ||
      discount_end === null
    ) {
      context.addIssue({
        code: "custom",
        path: ["discount_start"],
        message:
          "تخفیف به تاریخ شروع و پایان نیاز دارد.",
      });

      return;
    }

    if (
      moneyPattern.test(price_toman) &&
      BigInt(discount_price_toman) >=
        BigInt(price_toman)
    ) {
      context.addIssue({
        code: "custom",
        path: ["discount_price_toman"],
        message:
          "قیمت تخفیف باید کمتر از قیمت اصلی باشد.",
      });
    }

    const start = Date.parse(discount_start);
    const end = Date.parse(discount_end);

    if (
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      end <= start
    ) {
      context.addIssue({
        code: "custom",
        path: ["discount_end"],
        message:
          "پایان تخفیف باید بعد از شروع آن باشد.",
      });
    }
  });

export type ProductCreateVariantInput = z.infer<
  typeof productCreateVariantSchema
>;

export const productCreateInputSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(200),

    description: z.string().trim().max(10_000),

    category_id: uuidSchema,

    brand_id: uuidSchema.nullable(),

    status: productStatusSchema,

    attributes: attributeValuesInputSchema,

    images: productImagesInputSchema,

    variants: z
      .array(productCreateVariantSchema)
      .min(1)
      .max(64),
  })
  .superRefine((product, context) => {
    if (
      !product.variants.some(
        (variant) => variant.active,
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message:
          "حداقل یک تنوع فعال الزامی است.",
      });
    }
  });

export type ValidatedProductCreateInput = z.infer<
  typeof productCreateInputSchema
>;

/*
 * Existing variants may have a real ID.
 * New variants must not contain an ID.
 */
export const productUpdateVariantSchema =
  productCreateVariantSchema.safeExtend({
    id: uuidSchema.optional(),
  });

/*
 * PUT is a complete replacement.
 * Keep all required product fields.
 */
export const productUpdateInputSchema = z
  .strictObject({
    ...productCreateInputSchema.shape,

    version: z
      .number()
      .int()
      .min(1)
      .max(2_147_483_647),

    variants: z
      .array(productUpdateVariantSchema)
      .min(1)
      .max(64),
  })
  .superRefine((product, context) => {
    if (
      !product.variants.some(
        (variant) => variant.active,
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message:
          "حداقل یک تنوع فعال الزامی است.",
      });
    }

    const existingIds = product.variants.flatMap(
      (variant) =>
        variant.id ? [variant.id] : [],
    );

    if (
      new Set(existingIds).size !==
      existingIds.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message:
          "شناسه یک تنوع چند بار تکرار شده است.",
      });
    }
  });

export type ValidatedProductUpdateInput = z.infer<
  typeof productUpdateInputSchema
>;

export const productDeleteInputSchema =
  z.strictObject({
    reason: z
      .string()
      .trim()
      .min(1, "دلیل حذف یا آرشیو الزامی است.")
      .max(1000),
  });

export const productDeleteResultSchema = z.union([
  z.strictObject({
    deleted: z.literal(true),
    archived: z.literal(false),
  }),

  z.strictObject({
    deleted: z.literal(false),
    archived: z.literal(true),
  }),
]);

export type ProductDeleteResult = z.infer<
  typeof productDeleteResultSchema
>;