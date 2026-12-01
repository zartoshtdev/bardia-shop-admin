import "server-only";

import { backendRequest } from "@/server/api/backend-client";
import { ApiError } from "@/shared/lib/api/api-error";

import {
  auditFilterSchema,
  auditPageSchema,
  type AuditFilter,
  type AuditPage,
} from "../schemas/audit-schema";

export async function listAuditHistoryFromBackend(
  bearerToken: string,
  filter: AuditFilter,
): Promise<AuditPage> {
  const validated = auditFilterSchema.parse(filter);

  const params = new URLSearchParams({
    entity: validated.entity,
    page: String(validated.page),
    limit: String(validated.limit ?? 20),
    sort: validated.sort ?? "newest",
  });

  if (validated.entity_id) {
    params.set("entity_id", validated.entity_id);
  }

  const payload = await backendRequest<unknown>(
    `/api/admin/audit?${params.toString()}`,
    { bearerToken },
  );

  const result = auditPageSchema.safeParse(payload);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
      message: "ساختار پاسخ تاریخچه معتبر نیست.",
    });
  }

  return result.data;
}