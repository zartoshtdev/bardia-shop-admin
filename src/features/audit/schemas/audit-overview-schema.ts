import { z } from "zod";

/*
 * ==================================================
 * 01. FILTER SCHEMA
 * ==================================================
 *
 * Global audit history.
 *
 * Unlike the existing auditFilterSchema:
 *
 * - entity is optional
 * - entity_id is optional
 * - entity_id is not necessarily a UUID
 * - all recorded events can be requested
 *
 * The existing audit schemas remain unchanged.
 */

const optionalFilterString = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .optional();

export const auditOverviewFilterSchema =
  z.strictObject({
    entity: optionalFilterString,

    entity_id: optionalFilterString,

    page: z
      .number()
      .int()
      .min(1)
      .max(100_000),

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
  });

/*
 * ==================================================
 * 02. EVENT SCHEMA
 * ==================================================
 *
 * The backend may return entity_id values
 * such as "1" for settings.
 *
 * The snapshots can contain arbitrary JSON.
 */

export const auditOverviewEventSchema =
  z.strictObject({
    id: z.string().min(1),

    actor: z.string(),

    action: z.string(),

    entity: z.string(),

    entity_id: z.string().nullable(),

    before_value: z.unknown(),

    after_value: z.unknown(),

    reason: z.string().nullable(),

    created_at: z.iso.datetime({
      offset: true,
    }),
  });

/*
 * ==================================================
 * 03. PAGINATED RESPONSE
 * ==================================================
 *
 * No "data" wrapper.
 */

export const auditOverviewPageSchema =
  z.strictObject({
    items: z.array(
      auditOverviewEventSchema,
    ),

    total: z
      .number()
      .int()
      .nonnegative(),

    page: z
      .number()
      .int()
      .positive(),

    limit: z
      .number()
      .int()
      .positive(),

    pages: z
      .number()
      .int()
      .nonnegative(),
  });

/*
 * ==================================================
 * 04. TYPES
 * ==================================================
 */

export type AuditOverviewFilter =
  z.infer<
    typeof auditOverviewFilterSchema
  >;

export type AuditOverviewEvent =
  z.infer<
    typeof auditOverviewEventSchema
  >;

export type AuditOverviewPage =
  z.infer<
    typeof auditOverviewPageSchema
  >;