import { z } from "zod";
import { articleContentSchema } from "./content";

export const revisionIdSchema = z.uuid();
export const revisionVersionSchema = z.number().int().min(1).max(2147483647);
const timestamp = z.iso.datetime({ offset: true });

export const revisionQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce
    .number()
    .int()
    .refine((n) => [10, 20, 50, 100].includes(n))
    .default(20),
  sort: z.enum(["newest", "oldest"]).default("newest"),
});

export const revisionSummarySchema = z.object({
  id: revisionIdSchema,
  article_id: revisionIdSchema,
  revision_number: z.number().int().min(1),
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(160),
  source: z.enum(["manual", "ai", "mock"]),
  change_type: z.string(),
  restored_from_revision_id: revisionIdSchema.nullable(),
  created_by: z.string(),
  created_at: timestamp,
});

export const revisionPageSchema = z.object({
  items: z.array(revisionSummarySchema),
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  pages: z.number().int().min(0),
});

export const revisionDetailSchema = revisionSummarySchema.extend({
  content: articleContentSchema,
  excerpt: z.string().max(500).nullish(),
  cover_media_id: revisionIdSchema.nullable(),
  author_id: revisionIdSchema.nullable(),
  category_id: revisionIdSchema.nullable(),
  seo_title: z.string().max(100).nullish(),
  seo_description: z.string().max(300).nullish(),
});

export const restoreBodySchema = z.strictObject({
  version: revisionVersionSchema,
});

export const restoreResponseSchema = z
  .object({
    id: revisionIdSchema,
    version: revisionVersionSchema,
    working_revision_id: revisionIdSchema,
  })
  .passthrough();

export type RevisionSummary = z.infer<typeof revisionSummarySchema>;
export type RevisionDetail = z.infer<typeof revisionDetailSchema>;
export type RevisionPage = z.infer<typeof revisionPageSchema>;
export type RevisionQuery = z.infer<typeof revisionQuerySchema>;
