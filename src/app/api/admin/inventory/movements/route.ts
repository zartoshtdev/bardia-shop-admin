import { ApiError } from "@/shared/lib/api/api-error";

import {
  adminJson,
  adminRouteError,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import {
  backendRequest,
} from "@/server/api/backend-client";

import {
  inventoryHistoryFiltersSchema,
} from "@/features/inventory/schemas/inventory-history-schema";

/*
 * ==================================================
 * 01. ROUTE CONFIGURATION
 * ==================================================
 */

export const dynamic = "force-dynamic";

/*
 * ==================================================
 * 02. SUPPORTED QUERY PARAMETERS
 * ==================================================
 */

const ALLOWED_PARAMS = new Set([
  "lot_id",
  "page",
  "limit",
  "sort",
]);

/*
 * ==================================================
 * 03. QUERY ERROR
 * ==================================================
 */

function invalidQuery(
  message: string,
): never {
  throw new ApiError({
    status: 400,
    code: "VALIDATION_ERROR",
    field: "query",
    message,
  });
}

/*
 * ==================================================
 * 04. GET INVENTORY MOVEMENTS
 * ==================================================
 *
 * GET /api/admin/inventory/movements
 *
 * Supported filters:
 *
 * lot_id: UUID (optional)
 * page: 1..100000
 * limit: 10 | 20 | 50 | 100
 * sort: newest | oldest
 *
 * No unsupported parameters are forwarded.
 */

export async function GET(
  request: Request,
) {
  try {
    /*
     * ----------------------------------------------
     * 04.1. REQUIRE ADMIN SESSION
     * ----------------------------------------------
     */

    const token =
      await requireAdminToken();

    /*
     * ----------------------------------------------
     * 04.2. READ QUERY PARAMETERS
     * ----------------------------------------------
     */

    const params =
      new URL(request.url).searchParams;

    /*
     * ----------------------------------------------
     * 04.3. REJECT UNKNOWN OR DUPLICATE PARAMS
     * ----------------------------------------------
     */

    for (const key of params.keys()) {
      if (!ALLOWED_PARAMS.has(key)) {
        invalidQuery(
          `پارامتر «${key}» پشتیبانی نمی‌شود.`,
        );
      }

      if (
        params.getAll(key).length !== 1
      ) {
        invalidQuery(
          `پارامتر «${key}» نباید تکرار شود.`,
        );
      }
    }

    /*
     * ----------------------------------------------
     * 04.4. VALIDATE PAGE FORMAT
     * ----------------------------------------------
     */

    const rawPage =
      params.get("page") ?? "1";

    if (
      !/^[1-9][0-9]{0,5}$/.test(
        rawPage,
      ) ||
      Number(rawPage) > 100_000
    ) {
      invalidQuery(
        "شماره صفحه باید بین ۱ تا ۱۰۰۰۰۰ باشد.",
      );
    }

    /*
     * ----------------------------------------------
     * 04.5. VALIDATE ALL FILTERS
     * ----------------------------------------------
     */

    const parsed =
      inventoryHistoryFiltersSchema.safeParse({
        lot_id:
          params.get("lot_id") ??
          undefined,

        page: Number(rawPage),

        limit: Number(
          params.get("limit") ?? "20",
        ),

        sort:
          params.get("sort") ??
          "newest",
      });

    if (!parsed.success) {
      invalidQuery(
        "فیلترهای گردش موجودی معتبر نیستند.",
      );
    }

    const filters = parsed.data;

    /*
     * ----------------------------------------------
     * 04.6. BUILD BACKEND QUERY
     * ----------------------------------------------
     */

    const upstreamParams =
      new URLSearchParams({
        page: String(filters.page),

        limit: String(filters.limit),

        sort: filters.sort,
      });

    if (filters.lot_id) {
      upstreamParams.set(
        "lot_id",
        filters.lot_id,
      );
    }

    /*
     * ----------------------------------------------
     * 04.7. REQUEST REAL BACKEND
     * ----------------------------------------------
     */

    const response =
      await backendRequest<unknown>(
        `/api/admin/inventory/movements?${upstreamParams.toString()}`,
        {
          method: "GET",
          bearerToken: token,
        },
      );

    /*
     * ----------------------------------------------
     * 04.8. RETURN UNCACHED RESULT
     * ----------------------------------------------
     */

    return adminJson(response);
  } catch (error) {
    return adminRouteError(error);
  }
}