import { z } from "zod";

/*
 * ==================================================
 * 01. SETTINGS RESPONSE SCHEMA
 * ==================================================
 *
 * GET /api/admin/settings
 *
 * All four fields belong to the same
 * settings record.
 */

export const inventorySettingsSchema = z.object({
  store_name: z
    .string()
    .min(1)
    .max(100),

  store_phone: z
    .string()
    .min(5)
    .max(30),

  expiry_warning_days: z
    .number()
    .int()
    .min(0)
    .max(730),

  reservation_minutes: z
    .number()
    .int()
    .min(5)
    .max(60),
});

export type InventorySettings = z.infer<
  typeof inventorySettingsSchema
>;

/*
 * ==================================================
 * 02. UPDATE SETTINGS SCHEMA
 * ==================================================
 *
 * PUT /api/admin/settings
 *
 * The backend requires all four fields.
 *
 * Unknown fields are rejected.
 */

export const updateInventorySettingsSchema =
  inventorySettingsSchema.strict();

export type UpdateInventorySettingsInput =
  z.infer<
    typeof updateInventorySettingsSchema
  >;