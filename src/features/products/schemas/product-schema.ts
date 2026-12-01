import { z } from "zod";

/*
 * Product status
 */

export const productStatusSchema = z.enum([
  "draft",
  "published",
  "archived",
]);

export type ProductStatus = z.infer<
  typeof productStatusSchema
>;

/*
 * Attribute values
 */

export const productAttributeValueSchema = z.union([
  z.string(),
  z.number().finite(),
  z.boolean(),
  z.array(z.string()),
]);

export const productAttributeValuesSchema = z.record(
  z.string(),
  productAttributeValueSchema,
);

export type ProductAttributeValue = z.infer<
  typeof productAttributeValueSchema
>;

export type ProductAttributeValues = z.infer<
  typeof productAttributeValuesSchema
>;

/*
 * Shared validators
 */

const uuidSchema = z.string().uuid();

const moneySchema = z
  .string()
  .regex(/^(0|[1-9][0-9]{0,11})$/);

const safeStockNumberSchema = z
  .number()
  .int()
  .min(0)
  .max(Number.MAX_SAFE_INTEGER);

/*
 * Product record
 *
 * Product itself has no direct price or stock.
 */

export const productRecordSchema = z.object({
  id: uuidSchema,

  name: z.string(),

  search_name: z.string(),

  description: z.string(),

  category_id: uuidSchema,

  brand_id: uuidSchema.nullable(),

  status: productStatusSchema,

  attributes: productAttributeValuesSchema,

  images: z.array(uuidSchema),

  created_at: z.string(),

  updated_at: z.string(),

  version: z.number().int().min(1),
});

export type ProductRecord = z.infer<
  typeof productRecordSchema
>;

/*
 * Matching variant in product list
 *
 * price_toman is the effective current price.
 * Stock fields are JSON numbers in list response.
 */

export const matchedVariantSchema = z.object({
  id: uuidSchema,

  sku: z.string(),

  options: productAttributeValuesSchema,

  price_toman: moneySchema,

  available: safeStockNumberSchema,

  physical: safeStockNumberSchema,

  held: safeStockNumberSchema,

  pending_dispatch: safeStockNumberSchema,
});

export type MatchedVariant = z.infer<
  typeof matchedVariantSchema
>;

/*
 * Product list item
 */

export const productListItemSchema =
  productRecordSchema.extend({
    exact_sku_match: z.boolean(),

    matched_variants: z.array(
      matchedVariantSchema,
    ),
  });

export type ProductListItem = z.infer<
  typeof productListItemSchema
>;

/*
 * Server-side pagination
 */

export const productListResponseSchema = z.object({
  items: z.array(productListItemSchema),

  total: z.number().int().min(0),

  page: z.number().int().min(1),

  limit: z.union([
    z.literal(10),
    z.literal(20),
    z.literal(50),
    z.literal(100),
  ]),

  pages: z.number().int().min(0),
});

export type ProductListResponse = z.infer<
  typeof productListResponseSchema
>;

/*
 * Full variant details
 *
 * Important:
 * Stock fields are strings in detail response.
 */

export const variantDetailSchema = z.object({
  id: uuidSchema,

  product_id: uuidSchema,

  sku: z.string(),

  search_sku: z.string(),

  options: productAttributeValuesSchema,

  price_toman: moneySchema,

  discount_price_toman: moneySchema.nullable(),

  discount_start: z.string().nullable(),

  discount_end: z.string().nullable(),

  images: z.array(uuidSchema),

  active: z.boolean(),

  low_stock_threshold: z.number().int().nullable(),

  created_at: z.string(),

  physical: z.string(),

  available: z.string(),

  held: z.string(),

  pending_dispatch: z.string(),

  current_price_toman: moneySchema,

  image_urls: z.array(z.string()),
});

export type VariantDetail = z.infer<
  typeof variantDetailSchema
>;

/*
 * Full product details
 */

export const productDetailSchema =
  productRecordSchema.extend({
    variants: z.array(variantDetailSchema),

    image_urls: z.array(z.string()),
  });

export type ProductDetail = z.infer<
  typeof productDetailSchema
>;

/*
 * Input types
 *
 * These are intentionally separate from response types.
 */

export type ProductVariantInput = {
  id?: string;

  sku: string;

  options: ProductAttributeValues;

  price_toman: string;

  discount_price_toman: string | null;

  discount_start: string | null;

  discount_end: string | null;

  images: string[];

  active: boolean;

  low_stock_threshold: number | null;
};

export type ProductCreateInput = {
  name: string;

  description: string;

  category_id: string;

  brand_id: string | null;

  status: ProductStatus;

  attributes: ProductAttributeValues;

  images: string[];

  variants: Array<
    Omit<ProductVariantInput, "id">
  >;
};

export type ProductUpdateInput = Omit<
  ProductCreateInput,
  "variants"
> & {
  version: number;

  variants: ProductVariantInput[];
};

/*
 * Product deletion may result in
 * physical deletion or automatic archive.
 */

export const productDeleteResultSchema = z.union([
  z.object({
    deleted: z.literal(true),
    archived: z.literal(false),
  }),

  z.object({
    deleted: z.literal(false),
    archived: z.literal(true),
  }),
]);

export type ProductDeleteResult = z.infer<
  typeof productDeleteResultSchema
>;