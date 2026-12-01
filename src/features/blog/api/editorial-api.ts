import { browserApi } from "@/shared/lib/api/browser-client";

import type {
  EditorialKind,
  EditorialPage,
  EditorialQuery,
  EditorialRecord,
} from "../schemas/editorial";

const path = {
  authors: "/api/admin/article-authors",
  categories: "/api/admin/article-categories",
} as const;

export function fetchEditorial(kind: EditorialKind, query: EditorialQuery, signal: AbortSignal) {
  const params = new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
    sort: query.sort,
  });

  if (query.q) {
    params.set("q", query.q);
  }

  if (query.active) {
    params.set("active", query.active);
  }

  return browserApi<EditorialPage>(`${path[kind]}?${params}`, { signal });
}

export function saveEditorial(kind: EditorialKind, payload: Record<string, unknown>, id?: string) {
  const target = id ? `${path[kind]}/${encodeURIComponent(id)}` : path[kind];

  return browserApi<EditorialRecord>(target, {
    method: id ? "PATCH" : "POST",
    json: payload,
  });
}
