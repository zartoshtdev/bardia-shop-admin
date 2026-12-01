import { z } from "zod";

export const auditEntitySchema = z.enum([
  "categories",
  "attribute",
  "lot",
  "order",
]);

export const auditFilterSchema = z.strictObject({
  entity: auditEntitySchema,
  entity_id: z.uuid().optional(),
  page: z.number().int().min(1).max(100_000),
  limit: z.union([
    z.literal(10),
    z.literal(20),
    z.literal(50),
    z.literal(100),
  ]).optional(),
  sort: z.enum(["newest", "oldest"]).optional(),
}).superRefine((filter, ctx) => {
  if (filter.entity !== "lot" && !filter.entity_id) {
    ctx.addIssue({
      code: "custom",
      path: ["entity_id"],
      message: "شناسه این موجودیت الزامی است.",
    });
  }
});

export const auditEventSchema = z.strictObject({
  id: z.uuid(),
  actor: z.string(),
  action: z.string(),
  entity: z.string(),
  entity_id: z.uuid().nullable(),
  before_value: z.unknown(),
  after_value: z.unknown(),
  reason: z.string().nullable(),
  created_at: z.iso.datetime({ offset: true }),
});

export const auditPageSchema = z.strictObject({
  items: z.array(auditEventSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  pages: z.number().int().nonnegative(),
});

export type AuditEntity = z.infer<typeof auditEntitySchema>;
export type AuditFilter = z.infer<typeof auditFilterSchema>;
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type AuditPage = z.infer<typeof auditPageSchema>;