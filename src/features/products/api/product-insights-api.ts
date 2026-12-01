import { z } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

const paginationSchema = {
  total: z.number().int().nonnegative(),

  page: z.number().int().positive(),

  limit: z.number().int().positive(),

  pages: z.number().int().nonnegative(),
};

const productLotSchema = z.object({
  id: z.uuid(),

  variant_id: z.uuid(),

  batch_code: z.string(),

  expires_on: z.string(),

  on_hand: z.number().int(),

  sellable: z.boolean(),

  held: z.number().int(),

  committed: z.number().int(),

  available: z.number().int(),

  created_at: z.string(),

  sku: z.string(),

  product_name: z.string(),
});

const lotsPageSchema = z.object({
  ...paginationSchema,

  items: z.array(productLotSchema),
});

const auditEventSchema = z.object({
  id: z.string().min(1),

  actor: z.string(),

  action: z.string(),

  entity: z.string(),

  entity_id: z.string().nullable(),

  before_value: z.unknown(),

  after_value: z.unknown(),

  reason: z.string().nullable(),

  created_at: z.string(),
});

const auditPageSchema = z.object({
  ...paginationSchema,

  items: z.array(auditEventSchema),
});

export type ProductLot = z.infer<
  typeof productLotSchema
>;

export type ProductLotsPage = z.infer<
  typeof lotsPageSchema
>;

export type ProductAuditPage = z.infer<
  typeof auditPageSchema
>;

function parseResponse<T>(
  response: unknown,
  schema: z.ZodType<T>,
): T {
  const parsed = schema.safeParse(response);

  if (!parsed.success) {
    throw new ApiError({
      status: null,

      code: "INVALID_RESPONSE",

      message:
        "پاسخ اطلاعات تکمیلی محصول معتبر نیست.",
    });
  }

  return parsed.data;
}

export async function getProductLots(
  variantId: string,
  page: number,
  signal?: AbortSignal,
): Promise<ProductLotsPage> {
  const params = new URLSearchParams({
    variant_id: variantId,

    page: String(page),
  });

  const response = await browserApi<unknown>(
    `/api/admin/inventory/lots?${params.toString()}`,
    {
      method: "GET",
      signal,
    },
  );

  return parseResponse(
    response,
    lotsPageSchema,
  );
}

export async function getProductHistory(
  productId: string,
  page: number,
  signal?: AbortSignal,
): Promise<ProductAuditPage> {
  const response = await browserApi<unknown>(
    `/api/admin/products/${encodeURIComponent(
      productId,
    )}/history?page=${page}`,
    {
      method: "GET",
      signal,
    },
  );

  return parseResponse(
    response,
    auditPageSchema,
  );
}