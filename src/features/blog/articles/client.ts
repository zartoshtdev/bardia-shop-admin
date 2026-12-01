import { browserApi } from "@/shared/lib/api/browser-client";

import type { ArticleDetail, ArticlePage, ArticleQuery } from "./schema";

const base = "/api/admin/articles";

export function getArticles(query: ArticleQuery, signal: AbortSignal) {
  const params = new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
    sort: query.sort,
  });

  if (query.q) {
    params.set("q", query.q);
  }

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.author_id) {
    params.set("author_id", query.author_id);
  }

  if (query.category_id) {
    params.set("category_id", query.category_id);
  }

  return browserApi<ArticlePage>(`${base}?${params}`, { signal });
}

export function getArticle(id: string, signal: AbortSignal) {
  return browserApi<ArticleDetail>(`${base}/${encodeURIComponent(id)}`, { signal });
}

export function saveArticle(payload: Record<string, unknown>, id?: string) {
  if (!id) {
    return Promise.reject(new Error("Manual article creation is disabled. Use /blog/generation."));
  }

  return browserApi<ArticleDetail>(`${base}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: payload,
  });
}
