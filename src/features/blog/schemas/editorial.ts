import { z } from "zod";

export type EditorialKind = "authors" | "categories";

export type EditorialSort = "newest" | "oldest";

export type EditorialStatus = "all" | "true" | "false";

const uuid = z.uuid();

const version = z.number().int().min(1).max(2147483647);

const dateTime = z.iso.datetime({
  offset: true,
});

const title = z.string().trim().min(1).max(120);

const slug = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const authorSchema = z.object({
  id: uuid,
  display_name: z.string(),
  bio: z.string(),
  avatar_media_id: uuid.nullable(),
  active: z.boolean(),
  version,
  created_at: dateTime,
  updated_at: dateTime,
});

export const categorySchema = z.object({
  id: uuid,
  name: z.string(),
  slug: z.string(),
  active: z.boolean(),
  position: z.number().int(),
  version,
  created_at: dateTime,
  updated_at: dateTime,
});

export const authorCreateSchema = z.strictObject({
  display_name: title,

  bio: z.string().max(2000).optional(),

  avatar_media_id: uuid.nullable().optional(),

  active: z.boolean().optional(),
});

export const categoryCreateSchema = z.strictObject({
  name: title,
  slug,

  active: z.boolean().optional(),

  position: z.number().int().min(0).max(1000000).optional(),
});

export const authorPatchSchema = authorCreateSchema.partial().extend({ version });

export const categoryPatchSchema = categoryCreateSchema.partial().extend({ version });

const pageBase = {
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  pages: z.number().int().min(0),
};

export const authorPageSchema = z.object({
  items: z.array(authorSchema),
  ...pageBase,
});

export const categoryPageSchema = z.object({
  items: z.array(categorySchema),
  ...pageBase,
});

export const editorialQuerySchema = z.strictObject({
  page: z.coerce.number<number>().int().min(1).max(100000).default(1),

  limit: z.coerce
    .number<number>()
    .int()
    .refine((value) => [10, 20, 50, 100].includes(value))
    .default(20),

  sort: z.enum(["newest", "oldest"]).default("newest"),

  q: z.string().trim().max(200).optional(),

  active: z.enum(["true", "false"]).optional(),
});

export type Author = z.infer<typeof authorSchema>;

export type ArticleCategory = z.infer<typeof categorySchema>;

export type EditorialRecord = Author | ArticleCategory;

export type EditorialPage = {
  items: EditorialRecord[];
  total: number;
  page: number;
  limit: number;
  pages: number;
};

export type EditorialQuery = z.output<typeof editorialQuerySchema>;
