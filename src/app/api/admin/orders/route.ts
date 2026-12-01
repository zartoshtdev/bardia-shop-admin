import {
  adminJson,
  adminRouteError,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import { backendRequest } from "@/server/api/backend-client";
import { ApiError } from "@/shared/lib/api/api-error";

import {
  ordersFilterSchema,
  ordersPageSchema,
} from "@/features/orders/schemas/orders-schema";

function positiveInt(value: string | null, fallback: number) {
  if (value === null) return fallback;
  return /^[1-9][0-9]*$/.test(value)
    ? Number(value)
    : Number.NaN;
}

export async function GET(request: Request) {
  try {
    const bearerToken = await requireAdminToken();
    const params = new URL(request.url).searchParams;

    const allowed = new Set([
      "page",
      "limit",
      "sort",
      "status",
      "q",
      "created_from",
      "created_to",
    ]);

    for (const key of params.keys()) {
      if (!allowed.has(key) || params.getAll(key).length !== 1) {
        return adminJson(
          {
            code: "VALIDATION_ERROR",
            message: "پارامترهای درخواست معتبر نیستند.",
            field: `query.${key}`,
          },
          400,
        );
      }
    }

    const parsed = ordersFilterSchema.safeParse({
      page: positiveInt(params.get("page"), 1),
      limit: positiveInt(params.get("limit"), 20),
      sort: params.get("sort") ?? "newest",
      status: params.get("status") ?? undefined,
      q: params.get("q") ?? undefined,
      created_from: params.get("created_from") ?? undefined,
      created_to: params.get("created_to") ?? undefined,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];

      return adminJson(
        {
          code: "VALIDATION_ERROR",
          message: issue?.message ?? "فیلترها معتبر نیستند.",
          field: `query.${String(issue?.path[0] ?? "query")}`,
        },
        400,
      );
    }

    const filters = parsed.data;

    const query = new URLSearchParams({
      page: String(filters.page),
      limit: String(filters.limit),
      sort: filters.sort,
    });

    if (filters.status) query.set("status", filters.status);
    if (filters.q) query.set("q", filters.q);
    if (filters.created_from) {
      query.set("created_from", filters.created_from);
    }
    if (filters.created_to) {
      query.set("created_to", filters.created_to);
    }

    const response = await backendRequest<unknown>(
      `/api/admin/orders?${query.toString()}`,
      { bearerToken },
    );

    const result = ordersPageSchema.safeParse(response);

    if (!result.success) {
      throw new ApiError({
        status: 502,
        code: "INVALID_BACKEND_RESPONSE",
        message: "ساختار پاسخ سفارش‌ها معتبر نیست.",
      });
    }

    return adminJson(result.data);
  } catch (error) {
    return adminRouteError(error);
  }
}