import { z } from "zod";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import {
  createProductOnBackend,
  listProductsFromBackend,
} from "@/features/products/server/products-service";

import {
  productCreateInputSchema,
} from "@/features/products/schemas/product-write-schema";

import {
  getProductFilterError,
  readProductListFilters,
} from "@/features/products/shared/lib/product-query";

/*
 * Query validation
 */

const uuidSchema = z.uuid();

const moneySchema = z
  .string()
  .regex(/^(0|[1-9][0-9]{0,11})$/);

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const timestamp = Date.parse(
      `${value}T00:00:00Z`,
    );

    if (!Number.isFinite(timestamp)) {
      return false;
    }

    return (
      new Date(timestamp)
        .toISOString()
        .slice(0, 10) === value
    );
  });

const pageSchema = z
  .string()
  .regex(/^[0-9]+$/)
  .refine((value) => {
    const page = Number(value);

    return (
      Number.isSafeInteger(page) &&
      page >= 1 &&
      page <= 100000
    );
  });

const brandIdsSchema = z
  .string()
  .refine((value) => {
    const ids = value.split(",");

    return (
      ids.length > 0 &&
      ids.every((id) =>
        uuidSchema.safeParse(id.trim()).success,
      )
    );
  });

const productQuerySchema = z.strictObject({
  page: pageSchema.optional(),

  limit: z
    .enum(["10", "20", "50", "100"])
    .optional(),

  sort: z
    .enum(["newest", "oldest"])
    .optional(),

  q: z.string().max(200).optional(),

  category_id: uuidSchema.optional(),

  brand_id: brandIdsSchema.optional(),

  status: z
    .enum(["draft", "published", "archived"])
    .optional(),

  min_price: moneySchema.optional(),

  max_price: moneySchema.optional(),

  stock: z
    .enum(["available", "out", "low"])
    .optional(),

  discount: z
    .enum(["true", "false"])
    .optional(),

  expiry: z
    .enum(["near", "expired"])
    .optional(),

  created_from: dateSchema.optional(),

  created_to: dateSchema.optional(),
});

/*
 * Product writes may exceed the shared
 * 8 KiB JSON body limit.
 *
 * Use a separate bounded reader without
 * increasing limits for other admin routes.
 */

const MAX_PRODUCT_BODY_BYTES =
  8 * 1024 * 1024;

async function readProductCreateBody(
  request: Request,
): Promise<unknown> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw new ApiError({
      status: 415,
      code: "INVALID_CONTENT_TYPE",
      message:
        "بدنه درخواست باید از نوع JSON باشد.",
    });
  }

  const contentLength = request.headers.get(
    "content-length",
  );

  if (contentLength !== null) {
    const declaredLength = Number(contentLength);

    if (
      !Number.isSafeInteger(declaredLength) ||
      declaredLength < 0
    ) {
      throw new ApiError({
        status: 400,
        code: "INVALID_REQUEST",
        message:
          "اندازه بدنه درخواست معتبر نیست.",
      });
    }

    if (
      declaredLength > MAX_PRODUCT_BODY_BYTES
    ) {
      throw new ApiError({
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message:
          "حجم اطلاعات محصول بیش از حد مجاز است.",
      });
    }
  }

  if (!request.body) {
    throw new ApiError({
      status: 400,
      code: "INVALID_REQUEST",
      message:
        "اطلاعات محصول ارسال نشده است.",
    });
  }

  const reader = request.body.getReader();

  const chunks: Uint8Array[] = [];

  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } =
        await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (
        totalBytes > MAX_PRODUCT_BODY_BYTES
      ) {
        throw new ApiError({
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
          message:
            "حجم اطلاعات محصول بیش از حد مجاز است.",
        });
      }

      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);

  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);

    offset += chunk.byteLength;
  }

  let payload: unknown;

  try {
    const json = new TextDecoder(
      "utf-8",
      {
        fatal: true,
      },
    ).decode(bytes);

    payload = JSON.parse(json);
  } catch {
    throw new ApiError({
      status: 400,
      code: "INVALID_REQUEST",
      message:
        "ساختار JSON ارسالی معتبر نیست.",
    });
  }

  return payload;
}

/*
 * GET /api/admin/products
 */

export async function GET(request: Request) {
  try {
    const bearerToken =
      await requireAdminToken();

    const url = new URL(request.url);

    const queryEntries: Record<string, string> =
      {};

    for (const [key, value] of url.searchParams) {
      if (
        Object.prototype.hasOwnProperty.call(
          queryEntries,
          key,
        )
      ) {
        throw new ApiError({
          status: 400,
          code: "VALIDATION_ERROR",
          message:
            "ارسال تکراری پارامتر جست‌وجو مجاز نیست.",
          field: `query.${key}`,
        });
      }

      queryEntries[key] = value;
    }

    const validation =
      productQuerySchema.safeParse(
        queryEntries,
      );

    if (!validation.success) {
      const issue =
        validation.error.issues[0];

      const field = issue?.path
        .map(String)
        .join(".");

      throw new ApiError({
        status: 400,
        code: "VALIDATION_ERROR",
        message:
          "پارامترهای جست‌وجوی محصولات معتبر نیستند.",
        field: field
          ? `query.${field}`
          : "query",
      });
    }

    const filters =
      readProductListFilters(
        url.searchParams,
      );

    const filterError =
      getProductFilterError(filters);

    if (filterError) {
      throw new ApiError({
        status: 400,
        code: "VALIDATION_ERROR",
        message: filterError,
        field: "query",
      });
    }

    const products =
      await listProductsFromBackend(
        bearerToken,
        filters,
      );

    return adminJson(products);
  } catch (error) {
    return adminRouteError(error);
  }
}

/*
 * POST /api/admin/products
 */

export async function POST(request: Request) {
  try {
    /*
     * Protect mutations using the same
     * security rules as categories.
     */

    assertAdminMutationRequest(request);

    const bearerToken =
      await requireAdminToken();

    /*
     * Read the body with a bounded parser.
     */

    const body =
      await readProductCreateBody(request);

    /*
     * Validate every input field.
     */

    const input =
      productCreateInputSchema.parse(body);

    /*
     * Send the validated payload
     * to the existing NestJS backend.
     */

    const product =
      await createProductOnBackend(
        bearerToken,
        input,
      );

    return adminJson(product, 201);
  } catch (error) {
    return adminRouteError(error);
  }
}