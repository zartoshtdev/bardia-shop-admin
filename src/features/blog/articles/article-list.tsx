"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useWorkspaceListState } from "@/features/admin-shell/shared/lib/workspace-list-state";

import { getArticles } from "./client";
import { ReferenceSelect, type ReferenceLookup } from "./reference-select";
import type { ArticlePage, ArticleRow } from "./schema";
import { t } from "./copy";

type StatusFilter = "" | "draft" | "published" | "archived";
type SortOrder = "newest" | "oldest";
type PageSize = 10 | 20 | 50 | 100;

const controlClass =
  "mt-1 block min-h-11 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand";

function showDate(value: string | null | undefined): string {
  if (!value) return t.notSpecified;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? t.notSpecified
    : new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(date);
}

function statusLabel(status: ArticleRow["status"]): string {
  switch (status) {
    case "draft":
      return t.draft;
    case "published":
      return t.published;
    case "archived":
      return t.archived;
  }
}

type ResolutionIssue = "loading" | "empty" | "choose" | "offline" | "error" | null;

type ReferenceResolution = {
  id: string;
  issue: ResolutionIssue;
};

function normalizedName(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fa");
}

function resolveReferenceFilter(id: string, lookup: ReferenceLookup): ReferenceResolution {
  if (id) {
    return { id, issue: null };
  }

  if (!lookup.query.trim() || lookup.phase === "idle") {
    return { id: "", issue: null };
  }

  if (lookup.phase === "loading") {
    return { id: "", issue: "loading" };
  }

  if (lookup.phase === "offline") {
    return { id: "", issue: "offline" };
  }

  if (lookup.phase === "error") {
    return { id: "", issue: "error" };
  }

  if (lookup.matches.length === 0) {
    return { id: "", issue: "empty" };
  }

  const exact = lookup.matches.filter(
    (item) => normalizedName(item.name) === normalizedName(lookup.query),
  );

  const unique =
    exact.length === 1 ? exact[0] : lookup.matches.length === 1 ? lookup.matches[0] : undefined;

  // Auto-filter when exactly one match exists.
  // Otherwise require choosing the intended name.
  return unique ? { id: unique.id, issue: null } : { id: "", issue: "choose" };
}

function referenceIssueMessage(issue: Exclude<ResolutionIssue, null>, field: string): string {
  switch (issue) {
    case "loading":
      return "در حال جست‌وجوی " + field + "...";

    case "empty":
      return "نتیجه‌ای یافت نشد.";

    case "choose":
      return "چند نتیجه برای " + field + " پیدا شد؛ یکی از نام‌های زیر کادر را انتخاب کنید.";

    case "offline":
      return "اینترنت قطع است؛ جست‌وجوی " + field + " امکان‌پذیر نیست.";

    case "error":
      return "دریافت فهرست " + field + " ناموفق بود؛ دوباره تلاش کنید.";
  }
}

export function ArticleList() {
  const [search, setSearch] = useWorkspaceListState("blog:articles:search", "");
  const [status, setStatus] = useWorkspaceListState<StatusFilter>("blog:articles:status", "");
  const [sort, setSort] = useWorkspaceListState<SortOrder>("blog:articles:sort", "newest");
  const [limit, setLimit] = useWorkspaceListState<PageSize>("blog:articles:limit", 20);
  const [page, setPage] = useWorkspaceListState("blog:articles:page", 1);
  const [authorId, setAuthorId] = useWorkspaceListState("blog:articles:author", "");
  const [categoryId, setCategoryId] = useWorkspaceListState("blog:articles:category", "");

  const [authorLookup, setAuthorLookup] = useState<ReferenceLookup>({
    query: "",
    phase: "idle",
    matches: [],
  });

  const [categoryLookup, setCategoryLookup] = useState<ReferenceLookup>({
    query: "",
    phase: "idle",
    matches: [],
  });
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState<ArticlePage | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  const authorFilter = resolveReferenceFilter(authorId, authorLookup);

  const categoryFilter = resolveReferenceFilter(categoryId, categoryLookup);

  const lookupMessage = authorFilter.issue
    ? referenceIssueMessage(authorFilter.issue, "نویسنده")
    : categoryFilter.issue
      ? referenceIssueMessage(categoryFilter.issue, "دسته‌بندی")
      : null;

  useEffect(() => {
    const controller = new AbortController();

    if (lookupMessage) {
      // Hide unrelated articles until the
      // name lookup has been resolved.
      setResult(null);
      setState("ready");

      return () => controller.abort();
    }
    setState("loading");

    const timer = window.setTimeout(
      () => {
        void getArticles(
          {
            page,
            limit,
            sort,
            ...(search.trim() ? { q: search.trim() } : {}),
            ...(status ? { status } : {}),
            ...(authorFilter.id ? { author_id: authorFilter.id } : {}),
            ...(categoryFilter.id ? { category_id: categoryFilter.id } : {}),
          },
          controller.signal,
        )
          .then((data) => {
            if (controller.signal.aborted) return;
            setResult(data);
            setState("ready");
          })
          .catch(() => {
            if (controller.signal.aborted) return;
            setState("error");
          });
      },
      search.trim() ? 300 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    search,
    status,
    sort,
    limit,
    page,
    authorFilter.id,
    categoryFilter.id,
    lookupMessage,
    retryCount,
  ]);

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  const totalPages = Math.max(1, result?.pages ?? 0);

  return (
    <main dir="rtl" className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mt-2 text-2xl font-bold text-ink">{t.articles}</h1>
        </div>
        <Link
          href="/blog/generation"
          className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white"
        >
          {t.newArticle}
        </Link>
      </header>

      <section
        aria-label={t.filters}
        className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="text-sm font-medium text-ink">
          {t.search}
          <input
            type="search"
            maxLength={200}
            className={controlClass}
            value={search}
            onChange={(e) => changeSearch(e.target.value)}
          />
        </label>
        <label className="text-sm font-medium text-ink">
          {t.status}
          <select
            className={controlClass}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter);
              setPage(1);
            }}
          >
            <option value="">{t.all}</option>
            <option value="draft">{t.draft}</option>
            <option value="published">{t.published}</option>
            <option value="archived">{t.archived}</option>
          </select>
        </label>
        <label className="text-sm font-medium text-ink">
          {t.sort}
          <select
            className={controlClass}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as SortOrder);
              setPage(1);
            }}
          >
            <option value="newest">{t.newest}</option>
            <option value="oldest">{t.oldest}</option>
          </select>
        </label>
        <label className="text-sm font-medium text-ink">
          {t.pageSize}
          <select
            className={controlClass}
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value) as PageSize);
              setPage(1);
            }}
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <ReferenceSelect
          onLookup={(lookup) => {
            setAuthorLookup(lookup);
            setPage(1);
          }}
          singleInput
          searchScope="articles-filter"
          kind="authors"
          label="نویسنده"
          value={authorId}
          onChange={(id) => {
            setAuthorId(id);
            setPage(1);
          }}
        />
        <ReferenceSelect
          onLookup={(lookup) => {
            setCategoryLookup(lookup);
            setPage(1);
          }}
          singleInput
          searchScope="articles-filter"
          kind="categories"
          label="دسته‌بندی"
          value={categoryId}
          onChange={(id) => {
            setCategoryId(id);
            setPage(1);
          }}
        />
      </section>

      {lookupMessage && (
        <p
          role="status"
          className="rounded-xl border border-dashed border-border bg-surface p-6 text-sm text-muted"
        >
          {lookupMessage}
        </p>
      )}

      {!lookupMessage && state === "loading" && (
        <p role="status" className="rounded-xl border border-border p-6 text-muted">
          {t.loading}
        </p>
      )}
      {!lookupMessage && state === "error" && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {t.loadError}{" "}
          <button type="button" className="underline" onClick={() => setRetryCount((n) => n + 1)}>
            {t.retry}
          </button>
        </div>
      )}
      {!lookupMessage && state === "ready" && result && result.items.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted">
          {authorFilter.id || categoryFilter.id
            ? "مقاله‌ای مطابق این نویسنده یا دسته‌بندی یافت نشد."
            : t.empty}
        </p>
      )}
      {!lookupMessage && state === "ready" && result && result.items.length > 0 && (
        <section aria-label={t.articles} className="grid gap-3 lg:grid-cols-2">
          {result.items.map((row) => (
            <article
              key={row.id}
              className="space-y-3 rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-canvas px-3 py-1 text-ink">
                  {statusLabel(row.status)}
                </span>
                {row.schedule_error ? (
                  <span className="rounded-full bg-red-100 px-3 py-1 text-red-800">
                    {t.scheduleError}
                  </span>
                ) : row.scheduled_at ? (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                    {t.scheduled}
                  </span>
                ) : null}
              </div>
              <h2 className="break-words text-lg font-semibold text-ink">{row.title}</h2>
              <p dir="ltr" className="break-all text-xs text-muted">
                {row.slug}
              </p>
              <p className="line-clamp-2 text-sm leading-7 text-muted">
                {row.excerpt || t.noExcerpt}
              </p>
              <p className="text-xs text-muted">
                {t.updated}: {showDate(row.updated_at)} / {t.version}: {row.version}
              </p>
              {row.scheduled_at && (
                <p className="text-xs text-muted">
                  {t.scheduleTime}: {showDate(row.scheduled_at)}
                </p>
              )}
              <Link
                href={`/blog/articles/${row.id}`}
                className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm text-brand hover:border-brand"
              >
                {t.editArticle}
              </Link>
            </article>
          ))}
        </section>
      )}
      {!lookupMessage && state === "ready" && result && (
        <nav
          aria-label={t.pagination}
          className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted"
        >
          <span>
            {result.total.toLocaleString("fa-IR")} {t.results} / {t.page}{" "}
            {page.toLocaleString("fa-IR")} {t.of} {totalPages.toLocaleString("fa-IR")}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              className="min-h-11 rounded-xl border border-border px-4 disabled:opacity-40"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              {t.previous}
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              className="min-h-11 rounded-xl border border-border px-4 disabled:opacity-40"
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              {t.next}
            </button>
          </div>
        </nav>
      )}
    </main>
  );
}
