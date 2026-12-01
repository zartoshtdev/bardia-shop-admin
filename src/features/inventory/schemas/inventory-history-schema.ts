import { z } from "zod";

/*
 * ==================================================
 * 01. SHARED FILTER TYPES
 * ==================================================
 *
 * Supported by inventory movements:
 *
 * lot_id
 * page
 * limit
 * sort
 *
 * Audit uses the same paging filters,
 * but calls its own existing endpoint.
 */

export const inventoryHistoryFiltersSchema = z
  .object({
    lot_id: z.uuid().optional(),

    page: z
      .number()
      .int()
      .min(1)
      .max(100_000),

    limit: z.union([
      z.literal(10),
      z.literal(20),
      z.literal(50),
      z.literal(100),
    ]),

    sort: z.enum([
      "newest",
      "oldest",
    ]),
  })
  .strict();

export type InventoryHistoryFilters =
  z.infer<
    typeof inventoryHistoryFiltersSchema
  >;

/*
 * ==================================================
 * 02. DEFAULT FILTERS
 * ==================================================
 */

export const DEFAULT_HISTORY_FILTERS:
  InventoryHistoryFilters = {
    page: 1,
    limit: 20,
    sort: "newest",
  };

/*
 * ==================================================
 * 03. HISTORY VIEW
 * ==================================================
 */

export const inventoryHistoryTabSchema =
  z.enum([
    "movements",
    "audit",
  ]);

export type InventoryHistoryTab =
  z.infer<
    typeof inventoryHistoryTabSchema
  >;

/*
 * ==================================================
 * 04. AUDIT RECORD
 * ==================================================
 *
 * before_value and after_value may contain
 * different object structures.
 *
 * Do not assume every audit event has
 * the same before/after fields.
 */

export const inventoryAuditRecordSchema =
  z.object({
    id: z.uuid(),

    actor: z.string(),

    action: z.string(),

    entity: z.string(),

    entity_id: z
      .uuid()
      .nullable(),

    before_value: z.unknown(),

    after_value: z.unknown(),

    reason: z
      .string()
      .nullable(),

    created_at: z.iso.datetime({
      offset: true,
    }),
  });

export type InventoryAuditRecord =
  z.infer<
    typeof inventoryAuditRecordSchema
  >;

/*
 * ==================================================
 * 05. PAGINATED AUDIT RESPONSE
 * ==================================================
 */

export const inventoryAuditResponseSchema =
  z.object({
    items: z.array(
      inventoryAuditRecordSchema,
    ),

    total: z
      .number()
      .int()
      .nonnegative(),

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

    pages: z
      .number()
      .int()
      .nonnegative(),
  });

export type InventoryAuditResponse =
  z.infer<
    typeof inventoryAuditResponseSchema
  >;