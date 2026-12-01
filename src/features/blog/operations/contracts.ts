import { z } from "zod";

export const jobId = z.uuid();

const dateTime = z.iso.datetime({ offset: true });

const limit = z.coerce
  .number<number>()
  .int()
  .refine((v) => [10, 20, 50, 100].includes(v));

export const operationsQuery = z.strictObject({
  page: z.coerce.number<number>().int().min(1).max(100_000).default(1),

  limit: limit.default(20),

  sort: z.enum(["newest", "oldest"]).default("newest"),
});

const selection = z
  .strictObject({
    product_id: jobId,

    display_type: z.enum(["text_link", "product_card"]),

    placement: z.enum(["middle", "after_section", "end"]),

    section_number: z.number().int().min(1).max(50).optional(),

    link_text: z.string().trim().min(1).max(200).optional(),
  })
  .superRefine((item, ctx) => {
    if ((item.placement === "after_section") !== (item.section_number !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "section_number requires after_section",
      });
    }
  });

export const generationRequest = z
  .strictObject({
    topic: z.string().trim().min(1).max(200),

    goal: z.enum(["educational", "buying_guide", "comparison"]),

    tone: z.enum(["friendly", "formal", "expert"]),

    length: z.enum(["short", "medium", "long"]),

    keywords: z.array(z.string().trim().min(1).max(100)).max(20),

    author_id: jobId,
    category_id: jobId,

    selected_products: z.array(selection).max(10),

    language: z.literal("fa-IR").optional(),

    audience: z.string().max(500).optional(),

    instructions: z.string().max(3000).optional(),

    must_cover: z.array(z.string().trim().min(1).max(300)).max(20).optional(),

    cover_media_id: jobId.nullable().optional(),
  })
  .superRefine((body, ctx) => {
    const ids = body.selected_products.map((item) => item.product_id);

    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["selected_products"],
        message: "Product IDs must be unique",
      });
    }
  });

const jobStatus = z.enum([
  "queued",
  "running",
  "validating",
  "retry_waiting",
  "succeeded",
  "failed",
  "cancelled",
]);

export const jobSummary = z.object({
  id: jobId,
  status: jobStatus,

  attempts: z.number().int().min(0).max(3),

  article_id: jobId.nullable(),
  error_code: z.string().nullable(),

  source: z.enum(["ai", "mock"]),

  provider: z.string(),
  model: z.string(),

  created_at: dateTime,
  updated_at: dateTime,
  available_at: dateTime,

  status_url: z.string(),
});

export const jobDetail = jobSummary.extend({
  input: z.record(z.string(), z.unknown()).nullable(),
});

export const deliveryEvent = z.object({
  id: jobId,
  article_id: jobId.nullable(),

  kind: z.string(),

  state: z.enum(["pending", "delivering", "delivered", "failed"]),

  attempts: z.number().int().min(0),

  error_code: z.string().nullable(),

  available_at: dateTime,
  created_at: dateTime,
  delivered_at: dateTime.nullable(),
});

function pageSchema<Item extends z.ZodType>(item: Item) {
  return z.object({
    items: z.array(item),
    total: z.number().int().min(0),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    pages: z.number().int().min(0),
  });
}

export const jobPage = pageSchema(jobSummary);
export const deliveryPage = pageSchema(deliveryEvent);

export const deliveryRetry = z.object({
  id: jobId,
  state: z.literal("pending"),
});

export const emptyActionBody = z.strictObject({});

export type GenerationInput = z.infer<typeof generationRequest>;

export type JobSummary = z.infer<typeof jobSummary>;

export type JobDetail = z.infer<typeof jobDetail>;

export type JobPage = z.infer<typeof jobPage>;

export type DeliveryEvent = z.infer<typeof deliveryEvent>;

export type DeliveryPage = z.infer<typeof deliveryPage>;

export type OperationQuery = z.infer<typeof operationsQuery>;
