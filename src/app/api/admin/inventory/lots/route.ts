import { z } from "zod";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import {
  backendRequest,
} from "@/server/api/backend-client";

/*
 * ==================================================
 * 01. NEXT.JS ROUTE CONFIGURATION
 * ==================================================
 *
 * Inventory data changes frequently.
 *
 * Always execute this route dynamically.
 * Responses are also returned with
 * Cache-Control: no-store by adminJson().
 */

export const dynamic = "force-dynamic";

/*
 * ==================================================
 * 02. CREATE INVENTORY LOT SCHEMA
 * ==================================================
 *
 * Used by POST.
 *
 * Quantity is a positive integer.
 * Available stock is calculated by the backend.
 */

const createInventoryLotSchema = z
  .object({
    variant_id: z.uuid(),

    batch_code: z
      .string()
      .trim()
      .min(1)
      .max(100),

    expires_on: z.iso.date(),

    quantity: z
      .number()
      .int()
      .min(1)
      .max(1_000_000),

    sellable: z.boolean(),

    reason: z
      .string()
      .trim()
      .min(1)
      .max(1000),
  })
  .strict();

/*
 * ==================================================
 * 03. ALLOWED INVENTORY QUERY PARAMETERS
 * ==================================================
 *
 * Only filters supported by the actual
 * backend inventory endpoint are allowed.
 */

const ALLOWED_QUERY_PARAMS = new Set([
  "variant_id",
  "page",
  "limit",
  "sort",
  "expiry",
]);

const ALLOWED_LIMITS = new Set([
  "10",
  "20",
  "50",
  "100",
]);

/*
 * ==================================================
 * 04. QUERY VALIDATION ERROR
 * ==================================================
 */

function invalidQuery(
  message: string,
): never {
  throw new ApiError({
    status: 400,
    code: "VALIDATION_ERROR",
    message,
    field: "query",
  });
}

/*
 * ==================================================
 * 05. GET INVENTORY LOTS
 * ==================================================
 *
 * Supported queries:
 *
 * - variant_id: optional UUID
 * - page: 1 to 100000
 * - limit: 10, 20, 50 or 100
 * - sort: newest or oldest
 * - expiry: near or expired
 *
 * Without variant_id, all inventory lots
 * can be listed.
 *
 * No local stock calculation is performed.
 */

export async function GET(request: Request) {
  try {
    /*
     * ----------------------------------------------
     * 05.1. REQUIRE ADMIN SESSION
     * ----------------------------------------------
     */

    const token = await requireAdminToken();

    /*
     * ----------------------------------------------
     * 05.2. READ QUERY PARAMETERS
     * ----------------------------------------------
     */

    const params = new URL(
      request.url,
    ).searchParams;

    /*
     * ----------------------------------------------
     * 05.3. REJECT UNSUPPORTED OR DUPLICATE FILTERS
     * ----------------------------------------------
     *
     * Avoid silently ignoring filters that the
     * backend does not support.
     */

    for (const key of params.keys()) {
      if (!ALLOWED_QUERY_PARAMS.has(key)) {
        invalidQuery(
          `پارامتر «${key}» پشتیبانی نمی‌شود.`,
        );
      }

      if (params.getAll(key).length !== 1) {
        invalidQuery(
          `پارامتر «${key}» نباید تکراری باشد.`,
        );
      }
    }

    /*
     * ----------------------------------------------
     * 05.4. VALIDATE PAGE
     * ----------------------------------------------
     */

    const rawPage =
      params.get("page") ?? "1";

    if (
      !/^[1-9][0-9]{0,5}$/.test(rawPage) ||
      Number(rawPage) > 100_000
    ) {
      invalidQuery(
        "شماره صفحه باید بین ۱ تا ۱۰۰۰۰۰ باشد.",
      );
    }

    /*
     * ----------------------------------------------
     * 05.5. VALIDATE PAGE LIMIT
     * ----------------------------------------------
     */

    const rawLimit =
      params.get("limit") ?? "20";

    if (!ALLOWED_LIMITS.has(rawLimit)) {
      invalidQuery(
        "تعداد هر صفحه باید ۱۰، ۲۰، ۵۰ یا ۱۰۰ باشد.",
      );
    }

    /*
     * ----------------------------------------------
     * 05.6. VALIDATE SORT
     * ----------------------------------------------
     */

    const rawSort =
      params.get("sort") ?? "newest";

    if (
      rawSort !== "newest" &&
      rawSort !== "oldest"
    ) {
      invalidQuery(
        "مرتب‌سازی باید newest یا oldest باشد.",
      );
    }

    /*
     * ----------------------------------------------
     * 05.7. VALIDATE EXPIRY FILTER
     * ----------------------------------------------
     */

    const rawExpiry =
      params.get("expiry");

    if (
      rawExpiry !== null &&
      rawExpiry !== "near" &&
      rawExpiry !== "expired"
    ) {
      invalidQuery(
        "فیلتر انقضا باید near یا expired باشد.",
      );
    }

    /*
     * ----------------------------------------------
     * 05.8. PREPARE BACKEND QUERY
     * ----------------------------------------------
     */

    const upstreamParams =
      new URLSearchParams({
        page: rawPage,
        limit: rawLimit,
        sort: rawSort,
      });

    /*
     * ----------------------------------------------
     * 05.9. OPTIONAL VARIANT FILTER
     * ----------------------------------------------
     *
     * When absent, the backend returns
     * inventory lots across all variants.
     */

    const rawVariantId =
      params.get("variant_id");

    if (rawVariantId !== null) {
      const variantId =
        validateAdminResourceId(
          rawVariantId,
        );

      upstreamParams.set(
        "variant_id",
        variantId,
      );
    }

    /*
     * ----------------------------------------------
     * 05.10. OPTIONAL EXPIRY FILTER
     * ----------------------------------------------
     */

    if (rawExpiry !== null) {
      upstreamParams.set(
        "expiry",
        rawExpiry,
      );
    }

    /*
     * ----------------------------------------------
     * 05.11. FETCH FROM REAL BACKEND
     * ----------------------------------------------
     *
     * backendRequest uses the existing
     * server-side API client.
     *
     * No additional caching is introduced.
     */

    const response =
      await backendRequest<unknown>(
        `/api/admin/inventory/lots?${upstreamParams.toString()}`,
        {
          method: "GET",
          bearerToken: token,
        },
      );

    /*
     * ----------------------------------------------
     * 05.12. RETURN INVENTORY LIST
     * ----------------------------------------------
     *
     * adminJson includes:
     *
     * Cache-Control: no-store
     */

    return adminJson(response);
  } catch (error) {
    return adminRouteError(error);
  }
}

/*
 * ==================================================
 * 06. CREATE INVENTORY LOT
 * ==================================================
 *
 * This operation creates a new lot.
 *
 * It is NOT an adjustment to an existing lot.
 *
 * Do not automatically retry creation after
 * a network timeout or unknown outcome.
 */

export async function POST(request: Request) {
  try {
    /*
     * ----------------------------------------------
     * 06.1. VERIFY MUTATION REQUEST
     * ----------------------------------------------
     */

    assertAdminMutationRequest(request);

    /*
     * ----------------------------------------------
     * 06.2. REQUIRE ADMIN SESSION
     * ----------------------------------------------
     */

    const token = await requireAdminToken();

    /*
     * ----------------------------------------------
     * 06.3. VALIDATE REQUEST BODY
     * ----------------------------------------------
     */

    const input = await readValidatedAdminBody(
      request,
      createInventoryLotSchema,
    );

    /*
     * ----------------------------------------------
     * 06.4. CREATE LOT ON BACKEND
     * ----------------------------------------------
     */

    const response =
      await backendRequest<unknown>(
        "/api/admin/inventory/lots",
        {
          method: "POST",
          json: input,
          bearerToken: token,
        },
      );

    /*
     * ----------------------------------------------
     * 06.5. RETURN CREATED LOT
     * ----------------------------------------------
     */

    return adminJson(response, 201);
  } catch (error) {
    return adminRouteError(error);
  }
}