import {
  adminJson,
  adminRouteError,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import { listAuditHistoryFromBackend } from "@/features/audit/server/audit-service";
import { auditFilterSchema } from "@/features/audit/schemas/audit-schema";

function parseNumber(value: string | null, fallback?: number) {
  if (value === null) return fallback;
  return /^[1-9][0-9]*$/.test(value) ? Number(value) : Number.NaN;
}

export async function GET(request: Request) {
  try {
    const bearerToken = await requireAdminToken();
    const params = new URL(request.url).searchParams;

    const filter = auditFilterSchema.safeParse({
      entity: params.get("entity"),
      entity_id: params.get("entity_id") ?? undefined,
      page: parseNumber(params.get("page"), 1),
      limit: parseNumber(params.get("limit")),
      sort: params.get("sort") ?? undefined,
    });

    if (!filter.success) {
      const issue = filter.error.issues[0];

      return adminJson(
        {
          code: "VALIDATION_ERROR",
          message: issue?.message ?? "پارامترهای تاریخچه معتبر نیستند.",
          field: `query.${String(issue?.path[0] ?? "query")}`,
        },
        400,
      );
    }

    const history = await listAuditHistoryFromBackend(
      bearerToken,
      filter.data,
    );

    return adminJson(history);
  } catch (error) {
    return adminRouteError(error);
  }
}