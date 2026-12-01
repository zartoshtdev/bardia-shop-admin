import { z } from "zod";
import { articleContentSchema } from "./content";

const uuid = z.uuid();

const status = z.enum(["draft", "published", "archived"]);

const source = z.enum(["manual", "ai", "mock"]);

const nullableUuid = uuid.nullable();

const optionalDate = z.string().nullable().optional();

const issue = z.object({
  code: z.string(),
  message: z.string(),
  at: z.string(),
});

const slug = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u);

const text = (max: number) => z.string().max(max);

export const metadataSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),

  slug,

  excerpt: text(500).optional(),

  cover_media_id: nullableUuid.optional(),

  author_id: nullableUuid.optional(),

  category_id: nullableUuid.optional(),

  seo_title: text(100).optional(),

  seo_description: text(300).optional(),
});

export const updateSchema = metadataSchema.partial().extend({
  content: articleContentSchema.optional(),
  version: z.number().int().min(1),
});

export const querySchema = z.strictObject({
  page: z.coerce.number<number>().int().min(1).max(100000).default(1),

  limit: z.coerce
    .number<number>()
    .int()
    .refine((value) => [10, 20, 50, 100].includes(value))
    .default(20),

  sort: z.enum(["newest", "oldest"]).default("newest"),

  q: z.string().trim().max(200).optional(),

  status: status.optional(),

  author_id: uuid.optional(),

  category_id: uuid.optional(),
});

export const rowSchema = z.object({
  id: uuid,

  status,

  version: z.number().int().min(1),

  title: z.string(),

  slug: z.string(),

  created_at: z.string(),

  updated_at: z.string(),

  published_at: optionalDate,

  scheduled_at: optionalDate,

  schedule_error: issue.nullable().optional(),

  excerpt: z.string().nullable().optional(),

  cover_media_id: nullableUuid.optional(),

  author_id: nullableUuid.optional(),

  category_id: nullableUuid.optional(),

  source,
});

export const pageSchema = z.object({
  items: z.array(rowSchema),

  total: z.number().int().min(0),

  page: z.number().int().min(1),

  limit: z.number().int().min(1),

  pages: z.number().int().min(0),
});

export const detailSchema = z.object({
  id: uuid,

  status,

  version: z.number().int().min(1),

  working_revision_id: uuid,

  published_revision_id: nullableUuid.optional(),

  scheduled_revision_id: nullableUuid.optional(),

  scheduled_at: optionalDate,

  first_published_at: z.iso.datetime({ offset: true }).nullable(),

  published_at: optionalDate,

  schedule_error: issue.nullable().optional(),

  draft: z.object({
    id: uuid,

    title: z.string(),

    slug: z.string(),

    content: z.object({
      schema_version: z.literal(1),

      blocks: z.array(z.unknown()),
    }),

    excerpt: z.string().nullable().optional(),

    cover_media_id: nullableUuid.optional(),

    author_id: nullableUuid.optional(),

    category_id: nullableUuid.optional(),

    seo_title: z.string().nullable().optional(),

    seo_description: z.string().nullable().optional(),
  }),
});

export type ArticleRow = z.infer<typeof rowSchema>;

export type ArticlePage = z.infer<typeof pageSchema>;

export type ArticleDetail = z.infer<typeof detailSchema>;

export type ArticleQuery = z.output<typeof querySchema>;

export type ArticleMetadata = z.output<typeof metadataSchema>;
