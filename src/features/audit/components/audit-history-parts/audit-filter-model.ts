import {
  auditOverviewFilterSchema,
  type AuditOverviewPage,
} from "../../schemas/audit-overview-schema";

/*
 * ==================================================
 * 14. URL HELPERS
 * ==================================================
 */

function parsePositiveInteger(
  value: string | null,
  fallback: number,
): number {
  if (value === null) {
    return fallback;
  }

  return /^[1-9][0-9]*$/.test(value)
    ? Number(value)
    : Number.NaN;
}

export function readFilters(query: string) {
  const params = new URLSearchParams(query);

  return auditOverviewFilterSchema.safeParse({
    entity:
      params.get("entity") ?? undefined,

    entity_id:
      params.get("entity_id") ?? undefined,

    page: parsePositiveInteger(
      params.get("page"),
      1,
    ),

    limit: parsePositiveInteger(
      params.get("limit"),
      20,
    ),

    sort:
      params.get("sort") ?? "newest",
  });
}

/*
 * ==================================================
 * 15. TYPES
 * ==================================================
 */

export type FilterDraft = {
  entity: string;
  entityId: string;
  sort: string;
  limit: string;
};

export type LoadState = {
  key: string;
  result: AuditOverviewPage | null;
  error: string | null;
};

export const defaultDraft: FilterDraft = {
  entity: "",
  entityId: "",
  sort: "newest",
  limit: "20",
};

export function getDraftFromQuery(
  query: string,
): FilterDraft {
  const params = new URLSearchParams(query);

  return {
    entity:
      params.get("entity") ?? "",

    entityId:
      params.get("entity_id") ?? "",

    sort:
      params.get("sort") ?? "newest",

    limit:
      params.get("limit") ?? "20",
  };
}
