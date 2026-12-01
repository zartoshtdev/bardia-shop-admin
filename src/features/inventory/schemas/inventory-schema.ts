import { z } from "zod";

/*
 * ==================================================
 * 01. SHARED VALIDATION SCHEMAS
 * ==================================================
 *
 * Inventory belongs to product variants.
 *
 * Important identifiers:
 *
 * product_id   -> Product
 * variant_id   -> Product variant
 * lot_id       -> Inventory lot
 * operation_id -> Unique stock adjustment operation
 *
 * Never use batch_code as the database lot ID.
 */

const uuidSchema = z.uuid();

const inventoryDateSchema = z.iso.date();

const inventoryDateTimeSchema = z.iso.datetime({
  offset: true,
});

const nonNegativeIntegerSchema = z
  .number()
  .int()
  .nonnegative();

const lotBatchCodeSchema = z
  .string()
  .trim()
  .min(1, "کد سری الزامی است.")
  .max(100, "کد سری نباید بیشتر از ۱۰۰ کاراکتر باشد.");

const inventoryReasonSchema = z
  .string()
  .trim()
  .min(1, "دلیل عملیات الزامی است.")
  .max(1000, "دلیل عملیات نباید بیشتر از ۱۰۰۰ کاراکتر باشد.");

/*
 * ==================================================
 * 02. INVENTORY LIST FILTERS
 * ==================================================
 *
 * These are the real backend filters.
 *
 * Unsupported filters such as product_id,
 * batch_code, q and sellable are intentionally
 * not included.
 */

export const inventoryLotsFiltersSchema = z
  .object({
    variant_id: uuidSchema.optional(),

    page: z
      .number()
      .int()
      .min(1)
      .max(100_000)
      .optional(),

    limit: z
      .union([
        z.literal(10),
        z.literal(20),
        z.literal(50),
        z.literal(100),
      ])
      .optional(),

    sort: z
      .enum(["newest", "oldest"])
      .optional(),

    expiry: z
      .enum(["near", "expired"])
      .optional(),
  })
  .strict();

export type InventoryLotsFilters = z.infer<
  typeof inventoryLotsFiltersSchema
>;

/*
 * ==================================================
 * 03. INVENTORY LOT RECORD
 * ==================================================
 *
 * Returned by:
 *
 * POST /api/admin/inventory/lots
 * PUT  /api/admin/inventory/lots/{id}
 *
 * This structure does not contain calculated
 * stock availability fields.
 */

export const inventoryLotSchema = z.object({
  id: uuidSchema,

  variant_id: uuidSchema,

  batch_code: z.string(),

  expires_on: inventoryDateSchema,

  on_hand: nonNegativeIntegerSchema,

  sellable: z.boolean(),

  created_at: inventoryDateTimeSchema,
});

export type InventoryLot = z.infer<
  typeof inventoryLotSchema
>;

/*
 * ==================================================
 * 04. INVENTORY LOT LIST ITEM
 * ==================================================
 *
 * Returned by the inventory GET endpoint.
 *
 * on_hand:
 *   Physical stock.
 *
 * held:
 *   Temporarily reserved stock.
 *
 * committed:
 *   Stock assigned to confirmed orders
 *   that have not been dispatched.
 *
 * available:
 *   Sellable quantity calculated by backend.
 *
 * IMPORTANT:
 * Never calculate and save available in UI.
 */

export const inventoryLotListItemSchema =
  inventoryLotSchema.extend({
    held: nonNegativeIntegerSchema,

    committed: nonNegativeIntegerSchema,

    available: nonNegativeIntegerSchema,

    sku: z.string(),

    product_name: z.string(),
  });

export type InventoryLotListItem = z.infer<
  typeof inventoryLotListItemSchema
>;

/*
 * ==================================================
 * 05. PAGINATED INVENTORY RESPONSE
 * ==================================================
 *
 * Empty results may return:
 *
 * items: []
 * total: 0
 * pages: 0
 */

export const inventoryLotsResponseSchema =
  z.object({
    items: z.array(
      inventoryLotListItemSchema,
    ),

    total: nonNegativeIntegerSchema,

    page: z
      .number()
      .int()
      .min(1),

    limit: z.union([
      z.literal(10),
      z.literal(20),
      z.literal(50),
      z.literal(100),
    ]),

    pages: nonNegativeIntegerSchema,
  });

export type InventoryLotsResponse = z.infer<
  typeof inventoryLotsResponseSchema
>;

/*
 * ==================================================
 * 06. CREATE INVENTORY LOT INPUT
 * ==================================================
 *
 * Creates a new batch of physical stock.
 *
 * quantity:
 *   Positive integer between 1 and 1,000,000.
 *
 * Do not include:
 *
 * - on_hand
 * - available
 * - held
 * - committed
 * - operation_id
 */

export const createInventoryLotInputSchema = z
  .object({
    variant_id: uuidSchema,

    batch_code: lotBatchCodeSchema,

    expires_on: inventoryDateSchema,

    quantity: z
      .number()
      .int()
      .min(1, "تعداد باید حداقل ۱ باشد.")
      .max(
        1_000_000,
        "تعداد نباید بیشتر از ۱۰۰۰۰۰۰ باشد.",
      ),

    sellable: z.boolean(),

    reason: inventoryReasonSchema,
  })
  .strict();

export type CreateInventoryLotInput = z.infer<
  typeof createInventoryLotInputSchema
>;

/*
 * ==================================================
 * 07. UPDATE LOT DETAILS INPUT
 * ==================================================
 *
 * Prepared for a future implementation step.
 *
 * Updating lot details must not modify
 * physical stock quantity.
 */

export const updateInventoryLotInputSchema = z
  .object({
    batch_code: lotBatchCodeSchema,

    expires_on: inventoryDateSchema,

    sellable: z.boolean(),

    reason: inventoryReasonSchema,
  })
  .strict();

export type UpdateInventoryLotInput = z.infer<
  typeof updateInventoryLotInputSchema
>;

/*
 * ==================================================
 * 08. STOCK ADJUSTMENT INPUT
 * ==================================================
 *
 * Prepared for the stock adjustment step.
 *
 * Positive delta:
 *   Increase physical stock.
 *
 * Negative delta:
 *   Decrease physical stock.
 *
 * Zero is not allowed.
 *
 * operation_id must remain identical when
 * retrying the same uncertain operation.
 */

export const adjustInventoryLotInputSchema = z
  .object({
    operation_id: uuidSchema,

    delta: z
      .number()
      .int()
      .min(-1_000_000)
      .max(1_000_000)
      .refine(
        (value) => value !== 0,
        "مقدار تغییر موجودی نباید صفر باشد.",
      ),

    reason: inventoryReasonSchema,
  })
  .strict();

export type AdjustInventoryLotInput = z.infer<
  typeof adjustInventoryLotInputSchema
>;

/*
 * ==================================================
 * 09. INVENTORY MOVEMENT
 * ==================================================
 *
 * A movement represents a physical stock
 * quantity change.
 *
 * Reservations and commitments do not
 * necessarily create inventory movements.
 */

export const inventoryMovementSchema = z.object({
  id: uuidSchema,

  lot_id: uuidSchema,

  delta: z.number().int(),

  reason: z.string(),

  order_id: uuidSchema.nullable(),

  operation_id: uuidSchema.nullable(),

  created_at: inventoryDateTimeSchema,
});

export type InventoryMovement = z.infer<
  typeof inventoryMovementSchema
>;

/*
 * ==================================================
 * 10. STOCK ADJUSTMENT RESPONSE
 * ==================================================
 *
 * replayed: true means the backend recognized
 * a previously completed operation.
 *
 * This is a successful idempotent response,
 * not another stock adjustment.
 */

export const inventoryAdjustmentResponseSchema =
  z.object({
    movement: inventoryMovementSchema,

    replayed: z.boolean(),
  });

export type InventoryAdjustmentResponse = z.infer<
  typeof inventoryAdjustmentResponseSchema
>;

/*
 * ==================================================
 * 11. PAGINATED MOVEMENTS RESPONSE
 * ==================================================
 */

export const inventoryMovementsResponseSchema =
  z.object({
    items: z.array(
      inventoryMovementSchema,
    ),

    total: nonNegativeIntegerSchema,

    page: z
      .number()
      .int()
      .min(1),

    limit: z.union([
      z.literal(10),
      z.literal(20),
      z.literal(50),
      z.literal(100),
    ]),

    pages: nonNegativeIntegerSchema,
  });

export type InventoryMovementsResponse = z.infer<
  typeof inventoryMovementsResponseSchema
>;