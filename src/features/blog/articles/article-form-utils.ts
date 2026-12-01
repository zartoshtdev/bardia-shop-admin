import { ApiError } from "@/shared/lib/api/api-error";
import type { ArticleDetail } from "./schema";
import { t } from "./copy";

export type SaveStatus =
  "saved" | "dirty" | "saving" | "invalid" | "failed" | "uncertain" | "conflict";

export type Fields = {
  title: string;
  slug: string;
  excerpt: string;
  seo_title: string;
  seo_description: string;
  cover_media_id: string;
  author_id: string;
  category_id: string;
};

export const empty: Fields = {
  title: "",
  slug: "",
  excerpt: "",
  seo_title: "",
  seo_description: "",
  cover_media_id: "",
  author_id: "",
  category_id: "",
};

export const input =
  "mt-2 block min-h-12 min-w-0 w-full max-w-full rounded-xl border border-border bg-canvas px-4 py-3 text-base leading-7 text-ink focus-visible:outline-2 focus-visible:outline-brand sm:text-sm";

export function fieldsFrom(article: ArticleDetail): Fields {
  const d = article.draft;

  return {
    title: d.title,
    slug: d.slug,
    excerpt: d.excerpt ?? "",
    seo_title: d.seo_title ?? "",
    seo_description: d.seo_description ?? "",
    cover_media_id: d.cover_media_id ?? "",
    author_id: d.author_id ?? "",
    category_id: d.category_id ?? "",
  };
}

export function payloadOf(fields: Fields): Record<string, unknown> {
  return {
    title: fields.title,
    slug: fields.slug,
    excerpt: fields.excerpt,
    seo_title: fields.seo_title,
    seo_description: fields.seo_description,
    cover_media_id: fields.cover_media_id.trim() || null,
    author_id: fields.author_id || null,
    category_id: fields.category_id || null,
  };
}

export function suggestedSlug(text: string) {
  const result = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

  return Array.from(result).slice(0, 160).join("").replace(/-+$/g, "");
}

export function errorMessage(error: unknown, action: "read" | "write" = "write"): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return t.sessionExpired;
    if (error.status === 404) return t.notFound;
    if (error.code === "VERSION_CONFLICT") return t.versionConflict;
    if (error.status === 409) return t.duplicate;
    if (error.status === 429) return t.rateLimit;
    if (error.status === 400) return t.invalidData;

    if (action === "write" && (error.status === null || error.status >= 500)) {
      return t.uncertainSave;
    }

    if (error.code === "TIMEOUT" || error.code === "NETWORK_ERROR" || error.code === "ABORTED") {
      return action === "write" ? t.uncertainSave : t.loadError;
    }
  }

  if (
    action === "write" &&
    (error instanceof TypeError || (error instanceof DOMException && error.name === "AbortError"))
  ) {
    return t.uncertainSave;
  }

  return action === "write" ? t.failedSave : t.loadError;
}
