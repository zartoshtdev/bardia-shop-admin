import { z } from "zod";

export const orderStatusSchema = z.enum([
  "pending",
  "shipped",
  "cancelled",
]);

const moneySchema = z.string().regex(/^\d+$/);

export const ordersFilterSchema = z.strictObject({
  page: z.number().int().min(1).max(100_000),
  limit: z.union([
    z.literal(10),
    z.literal(20),
    z.literal(50),
    z.literal(100),
  ]),
  sort: z.enum(["newest", "oldest"]),
  status: orderStatusSchema.optional(),
  q: z.string().trim().min(1).max(200).optional(),
  created_from: z.iso.date().optional(),
  created_to: z.iso.date().optional(),
}).refine(
  (v) =>
    !v.created_from ||
    !v.created_to ||
    v.created_from <= v.created_to,
  {
    path: ["created_to"],
    message: "تاریخ پایان نباید قبل از تاریخ شروع باشد.",
  },
);

export const recipientSchema = z.object({
  full_name: z.string(),
  phone: z.string(),
  province: z.string(),
  city: z.string(),
  address: z.string(),
  postal_code: z.string(),
  notes: z.string().optional(),
});

export const orderListItemSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  buyer_phone: z.string(),
  recipient: recipientSchema,
  total_toman: moneySchema,
  status: orderStatusSchema,
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
  tracking: z.string().nullable(),
});

export const ordersPageSchema = z.object({
  items: z.array(orderListItemSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  pages: z.number().int().nonnegative(),
});

const attributeValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
]);

const attributeValuesSchema = z.record(
  z.string(),
  attributeValueSchema,
);

const orderItemSchema = z.object({
  variant_id: z.uuid(),
  product_id: z.uuid(),
  sku: z.string(),
  name: z.string(),
  brand: z.string().nullable(),
  options: attributeValuesSchema,
  attributes: attributeValuesSchema,
  attribute_labels: z.record(
    z.string(),
    z.object({
      label: z.string(),
      unit: z.string().nullable(),
      is_variant: z.boolean(),
    }),
  ),
  quantity: z.number().int().positive(),
  unit_price_toman: moneySchema,
  original_price_toman: moneySchema,
  image_urls: z.array(z.string()),
});

const allocationSchema = z.object({
  id: z.uuid(),
  quantity: z.number().int().positive(),
  state: z.enum([
    "held",
    "committed",
    "shipped",
    "released",
  ]),
  lot_id: z.uuid(),
  variant_id: z.uuid(),
  batch_code: z.string(),
  expires_on: z.string(),
});

export const orderDetailSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  cart_id: z.string(),
  idempotency_key: z.string(),
  quote_id: z.string(),
  buyer_phone: z.string(),
  recipient: recipientSchema,
  items: z.array(orderItemSchema),
  total_toman: moneySchema,
  status: orderStatusSchema,
  shipping_cost_included: z.literal(false),
  tracking: z.string().nullable(),
  reason: z.string().nullable(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
  allocations: z.array(allocationSchema),
});

export const shipOrderInputSchema = z.strictObject({
  tracking: z.string().trim().min(1).max(200).optional(),
  note: z.string().trim().min(1).max(1000).optional(),
});

export const orderReasonInputSchema = z.strictObject({
  reason: z.string().trim().min(1).max(1000),
});

export const orderMutationResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["shipped", "cancelled"]),
  replayed: z.boolean(),
});

export const reallocateResponseSchema = z.strictObject({
  order_id: z.uuid(),
  allocations: z.array(z.object({
    lot_id: z.uuid(),
    quantity: z.number().int().positive(),
  })),
  requires_physical_packing_review: z.literal(true),
});

export type OrdersFilter = z.infer<typeof ordersFilterSchema>;
export type OrdersPage = z.infer<typeof ordersPageSchema>;
export type OrderDetail = z.infer<typeof orderDetailSchema>;
export type ShipOrderInput = z.infer<typeof shipOrderInputSchema>;
export type OrderReasonInput = z.infer<typeof orderReasonInputSchema>;