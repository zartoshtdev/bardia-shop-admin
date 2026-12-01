import { z } from "zod";
import { articleContentSchema } from "./content";

export const publicationIdSchema = z.uuid();

export const publicationVersionSchema = z.number().int().min(1).max(2147483647);

const dateTime = z.iso.datetime({ offset: true });

export const publicationIssueSchema = z.object({
  code: z.string(),
  field: z.string(),
  message: z.string(),
});

export const publicationValidationSchema = z.object({
  valid: z.boolean(),
  errors: z.array(publicationIssueSchema),
  warnings: z.array(publicationIssueSchema),
});

export const publicationStateSchema = z.object({
  id: publicationIdSchema,
  status: z.enum(["draft", "published", "archived"]),
  version: publicationVersionSchema,
  published_revision_id: publicationIdSchema.nullable(),
  scheduled_revision_id: publicationIdSchema.nullable(),
  scheduled_at: dateTime.nullable(),
  schedule_error: z
    .object({
      code: z.string(),
      message: z.string(),
      at: dateTime,
    })
    .nullable(),
  first_published_at: dateTime.nullable(),
  published_at: dateTime.nullable(),
});

export const publicationPreviewSchema = z.object({
  article: z
    .object({
      id: publicationIdSchema,
      version: publicationVersionSchema,
      working_revision_id: publicationIdSchema,
      draft: z
        .object({
          title: z.string(),
          slug: z.string(),
          content: articleContentSchema,
        })
        .passthrough(),
    })
    .passthrough(),

  context: z
    .object({
      author: z
        .object({
          id: publicationIdSchema,
          display_name: z.string(),
          active: z.boolean(),
        })
        .passthrough()
        .nullable(),

      category: z
        .object({
          id: publicationIdSchema,
          name: z.string(),
          active: z.boolean(),
        })
        .passthrough()
        .nullable(),

      products: z.array(
        z
          .object({
            id: publicationIdSchema,
            name: z.string(),
            canonical_path: z.string(),
            image_url: z.string().nullable(),
          })
          .passthrough(),
      ),

      media: z.array(
        z
          .object({
            id: publicationIdSchema,
            url: z.string(),
          })
          .passthrough(),
      ),

      validation: publicationValidationSchema,
    })
    .passthrough(),
});

export const publicationPublishBody = z.strictObject({
  version: publicationVersionSchema,
  revision_id: publicationIdSchema,
});

export const publicationScheduleBody = publicationPublishBody.extend({
  scheduled_at: dateTime,
});

export const publicationVersionBody = z.strictObject({
  version: publicationVersionSchema,
});

export const publicationValidateBody = z.strictObject({});

export const publicationDeleteBody = publicationVersionBody.extend({
  reason: z.string().trim().min(1).max(1000),
});

export const publicationDeleteResultSchema = z.object({
  id: publicationIdSchema,
  deleted: z.literal(true),
  version: publicationVersionSchema,
});

export type PublicationValidation = z.infer<typeof publicationValidationSchema>;

export type PublicationPreview = z.infer<typeof publicationPreviewSchema>;

export type PublicationState = z.infer<typeof publicationStateSchema>;

export type PublicationAction = "publish" | "schedule" | "cancel" | "unpublish" | "archive";
