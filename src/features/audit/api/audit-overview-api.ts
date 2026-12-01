import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

import {
  auditOverviewFilterSchema,
  auditOverviewPageSchema,
  type AuditOverviewFilter,
  type AuditOverviewPage,
} from "../schemas/audit-overview-schema";

/*
 * ==================================================
 * 01. GLOBAL AUDIT API CLIENT
 * ==================================================
 *
 * This client is only for the new
 * global audit history page.
 *
 * It does not replace audit-api.ts.
 */

export async function getAuditOverview(
  input: AuditOverviewFilter,
  signal?: AbortSignal,
): Promise<AuditOverviewPage> {
  /*
   * ----------------------------------------------
   * 01.1. VALIDATE FILTER
   * ----------------------------------------------
   */

  const filter =
    auditOverviewFilterSchema.parse(
      input,
    );

  /*
   * ----------------------------------------------
   * 01.2. BUILD QUERY
   * ----------------------------------------------
   */

  const params =
    new URLSearchParams({
      page: String(filter.page),

      limit: String(
        filter.limit ?? 20,
      ),

      sort:
        filter.sort ?? "newest",
    });

  if (filter.entity) {
    params.set(
      "entity",
      filter.entity,
    );
  }

  if (filter.entity_id) {
    params.set(
      "entity_id",
      filter.entity_id,
    );
  }

  /*
   * ----------------------------------------------
   * 01.3. CALL NEXT.JS BFF
   * ----------------------------------------------
   */

  const response =
    await browserApi<unknown>(
      `/api/admin/audit/overview?${params.toString()}`,
      {
        method: "GET",
        signal,
      },
    );

  /*
   * ----------------------------------------------
   * 01.4. VALIDATE RESPONSE
   * ----------------------------------------------
   */

  const result =
    auditOverviewPageSchema.safeParse(
      response,
    );

  if (!result.success) {
    throw new ApiError({
      status: null,

      code: "INVALID_RESPONSE",

      message:
        "ساختار پاسخ تاریخچه فعالیت‌ها معتبر نیست.",
    });
  }

  return result.data;
}