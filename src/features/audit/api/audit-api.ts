import { browserApi } from "@/shared/lib/api/browser-client";

import {
  auditFilterSchema,
  auditPageSchema,
  type AuditFilter,
  type AuditPage,
} from "../schemas/audit-schema";

export async function getAuditHistory(
  filter: AuditFilter,
): Promise<AuditPage> {
  const validated = auditFilterSchema.parse(filter);

const params = new URLSearchParams({
  entity: validated.entity,
  page: String(validated.page),
});

if (validated.entity_id) {
  params.set("entity_id", validated.entity_id);
}

  const payload = await browserApi<unknown>(
    `/api/admin/audit?${params.toString()}`,
  );

  return auditPageSchema.parse(payload);
}