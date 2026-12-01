import {
  adminJson,
  adminRouteError,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import {
  backendRequest,
} from "@/server/api/backend-client";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  auditOverviewFilterSchema,
  auditOverviewPageSchema,
} from "@/features/audit/schemas/audit-overview-schema";

export const dynamic = "force-dynamic";

/*
 * Parse positive integers.
 * Invalid values are rejected by Zod.
 */

function parsePositiveInteger(
  value: string | null,
  fallback?: number,
): number | undefined {
  if (value === null) {
    return fallback;
  }

  if (!/^[1-9][0-9]*$/.test(value)) {
    return Number.NaN;
  }

  return Number(value);
}

/*
 * GET /api/admin/audit/overview
 *
 * Uses the existing NestJS endpoint:
 * GET /api/admin/audit
 *
 * Read-only.
 */

export async function GET(
  request: Request,
) {
  try {
    const bearerToken =
      await requireAdminToken();

    const params =
      new URL(request.url).searchParams;

    const parsed =
      auditOverviewFilterSchema.safeParse({
        entity:
          params.get("entity") ?? undefined,

        entity_id:
          params.get("entity_id") ?? undefined,

        page:
          parsePositiveInteger(
            params.get("page"),
            1,
          ),

        limit:
          parsePositiveInteger(
            params.get("limit"),
          ),

        sort:
          params.get("sort") ?? undefined,
      });

    if (!parsed.success) {
      const issue =
        parsed.error.issues[0];

      return adminJson(
        {
          code: "VALIDATION_ERROR",

          message:
            issue?.message ??
            "پارامترهای تاریخچه معتبر نیستند.",

          field:
            `query.${String(
              issue?.path[0] ?? "query",
            )}`,
        },
        400,
      );
    }

    const filter = parsed.data;

    const backendParams =
      new URLSearchParams({
        page: String(filter.page),

        limit: String(
          filter.limit ?? 20,
        ),

        sort:
          filter.sort ?? "newest",
      });

    if (filter.entity) {
      backendParams.set(
        "entity",
        filter.entity,
      );
    }

    if (filter.entity_id) {
      backendParams.set(
        "entity_id",
        filter.entity_id,
      );
    }

    const response =
      await backendRequest<unknown>(
        `/api/admin/audit?${backendParams.toString()}`,
        {
          method: "GET",
          bearerToken,
        },
      );

    const result =
      auditOverviewPageSchema.safeParse(
        response,
      );

    if (!result.success) {
      throw new ApiError({
        status: 502,
        code: "INVALID_BACKEND_RESPONSE",
        message:
          "ساختار پاسخ تاریخچه سراسری معتبر نیست.",
      });
    }

    return adminJson(result.data);
  } catch (error) {
    return adminRouteError(error);
  }
}