"use client";

import { useEffect, useState } from "react";

import { getArticle } from "./client";
import type { ArticleDetail } from "./schema";
import { articleContentSchema } from "./content";
import { ArticleContentPreview } from "./content-editor";

import { listRevisions, getRevision, RevisionRequestError } from "./revision-client";

import type { RevisionPage, RevisionDetail } from "./revision-schema";

const button =
  "inline-flex min-h-11 min-w-0 max-w-full items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-center text-sm font-semibold leading-6 text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40";

const primaryButton =
  "inline-flex min-h-11 min-w-0 max-w-full items-center justify-center rounded-xl bg-brand px-4 py-2 text-center text-sm font-semibold leading-6 text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";

const activeButton =
  "inline-flex min-h-11 min-w-0 max-w-full items-center justify-center rounded-xl border-2 border-rose-500 bg-rose-50 px-4 py-2 text-center text-sm font-semibold leading-6 text-rose-700 transition-colors hover:bg-rose-100";

const comparisonPanel =
  "w-full min-w-0 max-w-full space-y-4 rounded-2xl border border-border bg-surface p-3 sm:p-5 [overflow-wrap:anywhere] [&_img]:max-w-full [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto";

type DetailMode = "view" | "compare";

const metadataFields = [
  ["title", "عنوان"],
  ["slug", "نشانی"],
  ["excerpt", "خلاصه"],
  ["seo_title", "عنوان سئو"],
  ["seo_description", "توضیحات سئو"],
  ["cover_media_id", "تصویر شاخص"],
  ["author_id", "نویسنده"],
  ["category_id", "دسته‌بندی"],
] as const;

function errorLabel(error: unknown): string {
  if (error instanceof RevisionRequestError) {
    if (error.status === 401) {
      return "نشست مدیریت منقضی شده است؛ دوباره وارد شوید.";
    }

    if (error.status === 404) {
      return "مقاله یا نسخه موردنظر پیدا نشد.";
    }

    if (error.status === 429) {
      return "تعداد درخواست‌ها بیش از حد مجاز است.";
    }

    if (error.status === 502) {
      return "پاسخ سرور معتبر نیست. دوباره تلاش کنید.";
    }
  }

  return "دریافت اطلاعات ناموفق بود. لطفاً دوباره تلاش کنید.";
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "ثبت نشده";
  }

  return String(value);
}

export function RevisionPanel({ id }: { id: string }) {
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [list, setList] = useState<RevisionPage | null>(null);

  const [page, setPage] = useState(1);

  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const [refresh, setRefresh] = useState(0);

  const [revisionId, setRevisionId] = useState<string | null>(null);

  const [selected, setSelected] = useState<RevisionDetail | null>(null);

  const [mode, setMode] = useState<DetailMode>("view");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const [error, setError] = useState("");

  // --------------------------------------------------
  // Load article and revision list
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    void Promise.all([
      getArticle(id, controller.signal),
      listRevisions(id, page, sort, controller.signal),
    ])
      .then(([current, revisions]) => {
        if (controller.signal.aborted) return;

        setArticle(current);
        setList(revisions);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;

        setError(errorLabel(cause));
        setArticle(null);
        setList(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id, page, sort, refresh]);

  // --------------------------------------------------
  // Load selected revision
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    if (!revisionId) {
      setSelected(null);
      setDetailLoading(false);

      return () => controller.abort();
    }

    setSelected(null);
    setDetailLoading(true);
    setError("");

    void getRevision(id, revisionId, controller.signal)
      .then((revision) => {
        if (!controller.signal.aborted) {
          setSelected(revision);
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(errorLabel(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setDetailLoading(false);
        }
      });

    return () => controller.abort();
  }, [id, revisionId]);

  // --------------------------------------------------
  // Scroll to selected revision
  // --------------------------------------------------

  useEffect(() => {
    if (!selected || detailLoading || selected.id !== revisionId) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      document.getElementById("revision-details")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [selected, detailLoading, revisionId]);

  // --------------------------------------------------
  // Revision actions
  // --------------------------------------------------

  function openRevision(nextId: string, nextMode: DetailMode) {
    setMode(nextMode);
    setError("");

    if (revisionId !== nextId) {
      setSelected(null);
      setRevisionId(nextId);
      return;
    }

    if (selected?.id === nextId) {
      window.requestAnimationFrame(() => {
        document.getElementById("revision-details")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }

  function closeRevision() {
    setRevisionId(null);
    setSelected(null);
    setMode("view");
    setError("");
  }

  // --------------------------------------------------
  // Comparison calculations
  // --------------------------------------------------

  const currentContent = article ? articleContentSchema.safeParse(article.draft.content) : null;

  const canCompare = Boolean(
    article && selected && selected.id === revisionId && currentContent?.success,
  );

  const changedFields =
    article && selected && selected.id === revisionId
      ? metadataFields.filter(([key]) => (selected[key] ?? "") !== (article.draft[key] ?? ""))
      : [];

  const contentChanged = Boolean(
    selected &&
    currentContent?.success &&
    JSON.stringify(selected.content) !== JSON.stringify(currentContent.data),
  );

  const selectedBlocks = selected?.content.blocks ?? [];

  const workingBlocks = currentContent?.success ? currentContent.data.blocks : [];

  const selectedBlockMap = new Map(
    selectedBlocks.map((block) => [block.id, JSON.stringify(block)]),
  );

  const workingBlockMap = new Map(workingBlocks.map((block) => [block.id, JSON.stringify(block)]));

  const addedBlocks = workingBlocks.filter((block) => !selectedBlockMap.has(block.id)).length;

  const removedBlocks = selectedBlocks.filter((block) => !workingBlockMap.has(block.id)).length;

  const modifiedBlocks = workingBlocks.filter(
    (block) =>
      selectedBlockMap.has(block.id) && selectedBlockMap.get(block.id) !== JSON.stringify(block),
  ).length;

  const selectedReady = Boolean(selected && selected.id === revisionId && !detailLoading);

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <main
      dir="rtl"
      className="
        w-full min-w-0 max-w-full space-y-6
        [overflow-wrap:anywhere]
        [&_img]:max-w-full
        [&_pre]:max-w-full
        [&_pre]:overflow-x-auto
      "
    >
      {/* ==============================================
          PAGE HEADER
      ============================================== */}

      <header className="w-full min-w-0 max-w-full space-y-4">
        <div className="min-w-0 space-y-2">
          <h1 className="break-words text-xl font-extrabold leading-9 text-ink sm:text-2xl">
            تاریخچه نسخه‌های مقاله
          </h1>

          <p className="max-w-3xl text-sm leading-8 text-muted">
            تمام نسخه‌های ذخیره‌شده مقاله در این بخش قابل مشاهده و مقایسه هستند. نسخه‌های تاریخی از
            این صفحه قابل ویرایش، بازیابی یا انتشار نیستند.
          </p>
        </div>

        {article && (
          <div
            className="
              flex w-full min-w-0 flex-col gap-2
              sm:flex-row sm:flex-wrap
              [&>span]:min-w-0
              [&>span]:max-w-full
              [&>span]:break-all
            "
          >
            <span className="rounded-xl border border-border bg-surface px-3 py-3 text-xs leading-6 text-ink">
              نسخه کاری فعلی: {article.working_revision_id}
            </span>

            {article.published_revision_id && (
              <span className="rounded-xl border border-green-300 bg-green-50 px-3 py-3 text-xs leading-6 text-green-800">
                نسخه منتشرشده: {article.published_revision_id}
              </span>
            )}
          </div>
        )}
      </header>

      {/* ==============================================
          ERROR MESSAGE
      ============================================== */}

      {error && (
        <p
          role="alert"
          className="w-full min-w-0 rounded-xl border border-red-300 bg-red-50 p-4 text-sm leading-7 text-red-700 [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      )}

      {/* ==============================================
          SORT AND RELOAD TOOLBAR
      ============================================== */}

      <section
        aria-label="کنترل‌های تاریخچه نسخه‌ها"
        className="
          grid w-full min-w-0 max-w-full
          grid-cols-1 items-stretch gap-3
          rounded-2xl border border-border
          bg-surface p-3
          sm:grid-cols-2 sm:items-end sm:p-4
          [&>*]:min-w-0
        "
      >
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold text-ink">
          ترتیب نسخه‌ها
          <select
            className="
              min-h-12 w-full min-w-0 max-w-full
              rounded-xl border border-border
              bg-canvas px-4 py-2
              text-base text-ink
              focus-visible:outline-2
              focus-visible:outline-brand
              sm:text-sm
            "
            value={sort}
            disabled={loading}
            onChange={(event) => {
              closeRevision();
              setPage(1);

              setSort(event.target.value as "newest" | "oldest");
            }}
          >
            <option value="newest">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
          </select>
        </label>

        <button
          type="button"
          className={`${button} w-full sm:justify-self-end`}
          disabled={loading}
          onClick={() => {
            closeRevision();
            setRefresh((value) => value + 1);
          }}
        >
          بارگذاری مجدد
        </button>
      </section>

      {/* ==============================================
          LOADING
      ============================================== */}

      {loading && (
        <p
          role="status"
          className="w-full min-w-0 rounded-xl border border-border bg-surface p-4 text-sm leading-7 text-muted"
        >
          در حال دریافت تاریخچه نسخه‌ها...
        </p>
      )}

      {/* ==============================================
          REVISION LIST
      ============================================== */}

      {list && !loading && (
        <section
          className="
            w-full min-w-0 max-w-full
            space-y-5 rounded-2xl
            border border-border bg-surface
            p-3 sm:p-5
            [overflow-wrap:anywhere]
          "
        >
          <h2 className="break-words text-lg font-bold leading-8 text-ink">
            نسخه‌های ثبت‌شده ({list.total})
          </h2>

          {list.items.length === 0 && (
            <p className="text-sm leading-7 text-muted">
              هنوز نسخه‌ای برای این مقاله ثبت نشده است.
            </p>
          )}

          <div className="w-full min-w-0 max-w-full space-y-3">
            {list.items.map((item) => {
              const isWorking = item.id === article?.working_revision_id;

              const isPublished = item.id === article?.published_revision_id;

              const isScheduled = item.id === article?.scheduled_revision_id;

              return (
                <article
                  key={item.id}
                  className="
                    flex w-full min-w-0 max-w-full
                    flex-col items-stretch gap-4
                    rounded-2xl border border-border
                    bg-canvas p-3
                    sm:p-4
                    lg:flex-row lg:items-center
                    lg:justify-between
                  "
                >
                  {/* Revision information */}

                  <div className="min-w-0 flex-1 space-y-3 [overflow-wrap:anywhere]">
                    <h3 className="min-w-0 break-words text-sm font-bold leading-8 text-ink sm:text-base">
                      نسخه {item.revision_number}: {item.title}
                    </h3>

                    <p className="text-xs leading-6 text-muted">
                      {new Date(item.created_at).toLocaleString("fa-IR")}
                    </p>

                    <div className="flex min-w-0 flex-wrap gap-2">
                      {isWorking && (
                        <span className="max-w-full rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold leading-6 text-green-800">
                          نسخه کاری فعلی
                        </span>
                      )}

                      {isPublished && (
                        <span className="max-w-full rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold leading-6 text-blue-800">
                          نسخه منتشرشده
                        </span>
                      )}

                      {isScheduled && (
                        <span className="max-w-full rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold leading-6 text-amber-800">
                          نسخه زمان‌بندی‌شده
                        </span>
                      )}

                      {!isWorking && !isPublished && !isScheduled && (
                        <span className="max-w-full rounded-full border border-border px-3 py-1.5 text-xs leading-6 text-muted">
                          نسخه تاریخی
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Revision action buttons */}

                  <div
                    className="
                      grid w-full min-w-0 grid-cols-1 gap-2
                      sm:grid-cols-2
                      lg:w-auto lg:flex lg:flex-wrap
                      lg:items-center
                      [&>button]:w-full
                      lg:[&>button]:w-auto
                    "
                  >
                    <button
                      type="button"
                      className={button}
                      disabled={detailLoading}
                      onClick={() => openRevision(item.id, "view")}
                    >
                      مشاهده
                    </button>

                    {!isWorking && (
                      <button
                        type="button"
                        className={primaryButton}
                        disabled={detailLoading || loading || !article}
                        onClick={() => openRevision(item.id, "compare")}
                      >
                        مقایسه با نسخه کاری
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* ==========================================
              PAGINATION
          ========================================== */}

          <nav
            aria-label="صفحه‌بندی نسخه‌های مقاله"
            className="
              grid w-full min-w-0
              grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]
              items-center gap-2 pt-3 text-center
              text-xs
              sm:flex sm:flex-wrap sm:justify-center
              sm:gap-3 sm:text-sm
              [&>button]:w-full
              sm:[&>button]:w-auto
            "
          >
            <button
              type="button"
              className={button}
              disabled={page <= 1 || loading}
              onClick={() => {
                closeRevision();
                setPage((value) => value - 1);
              }}
            >
              قبلی
            </button>

            <span className="min-w-0 whitespace-nowrap text-center text-xs leading-6 text-muted sm:text-sm">
              صفحه {list.page} از {Math.max(list.pages, 1)}
            </span>

            <button
              type="button"
              className={button}
              disabled={page >= list.pages || loading}
              onClick={() => {
                closeRevision();
                setPage((value) => value + 1);
              }}
            >
              بعدی
            </button>
          </nav>
        </section>
      )}

      {/* ==============================================
          SELECTED REVISION LOADING
      ============================================== */}

      {detailLoading && (
        <p
          role="status"
          className="w-full min-w-0 rounded-xl border border-border bg-surface p-4 text-sm leading-7"
        >
          در حال دریافت نسخه انتخاب‌شده...
        </p>
      )}

      {/* ==============================================
          SELECTED REVISION DETAILS
      ============================================== */}

      {selected && selectedReady && (
        <section
          id="revision-details"
          className="
            scroll-mt-6 w-full min-w-0 max-w-full
            space-y-6 rounded-2xl
            border border-border bg-surface
            p-3 sm:p-5 lg:p-6
            [overflow-wrap:anywhere]
            [&_img]:max-w-full
            [&_pre]:max-w-full
          "
        >
          {/* Detail header */}

          <header
            className="
              flex w-full min-w-0
              flex-col items-stretch gap-4
              sm:flex-row sm:items-start
              sm:justify-between
              [&>div]:min-w-0
              [&>button]:w-full
              sm:[&>button]:w-auto
            "
          >
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs font-semibold leading-6 text-brand">
                {mode === "view" ? "مشاهده نسخه ثبت‌شده" : "مقایسه نسخه‌ها"}
              </p>

              <h2 className="min-w-0 break-words text-lg font-bold leading-8 text-ink sm:text-xl [overflow-wrap:anywhere]">
                نسخه {selected.revision_number}: {selected.title}
              </h2>

              <p className="text-xs leading-6 text-muted">
                تاریخ ثبت: {new Date(selected.created_at).toLocaleString("fa-IR")}
              </p>
            </div>

            <button type="button" className={button} onClick={closeRevision}>
              بستن
            </button>
          </header>

          {/* ==========================================
              VIEW / COMPARE TABS
          ========================================== */}

          <div
            className="
              grid w-full min-w-0
              grid-cols-1 gap-2
              sm:grid-cols-2
              lg:flex lg:flex-wrap
              [&>button]:min-h-11
              [&>button]:w-full
              lg:[&>button]:w-auto
            "
          >
            <button
              type="button"
              className={mode === "view" ? activeButton : button}
              onClick={() => setMode("view")}
            >
              مشاهده نسخه
            </button>

            {selected.id !== article?.working_revision_id && (
              <button
                type="button"
                className={mode === "compare" ? activeButton : button}
                onClick={() => setMode("compare")}
              >
                مقایسه با نسخه کاری
              </button>
            )}
          </div>

          {/* ==========================================
              ARTICLE PREVIEW MODE
          ========================================== */}

          {mode === "view" && (
            <div className="w-full min-w-0 max-w-full">
              <article
                className="
                  mx-auto w-full min-w-0 max-w-4xl
                  overflow-hidden rounded-2xl
                  border border-slate-200 bg-white
                  shadow-sm sm:rounded-3xl
                  [overflow-wrap:anywhere]
                "
              >
                <header className="min-w-0 space-y-5 px-3 py-6 sm:px-10 sm:py-12">
                  <p className="text-xs font-semibold tracking-wide text-rose-700">مقاله</p>

                  <h1 className="min-w-0 break-words text-2xl font-extrabold leading-relaxed text-slate-950 sm:text-3xl lg:text-4xl">
                    {selected.title}
                  </h1>

                  {selected.excerpt && (
                    <p className="min-w-0 break-words text-sm leading-8 text-slate-600 sm:text-base sm:leading-9">
                      {selected.excerpt}
                    </p>
                  )}

                  <p className="min-w-0 break-words text-xs leading-6 text-slate-500">
                    نسخه {selected.revision_number}
                    {" · "}
                    {new Date(selected.created_at).toLocaleDateString("fa-IR")}
                  </p>
                </header>

                {selected.cover_media_id &&
                  /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(selected.cover_media_id) && (
                    <div className="w-full min-w-0 px-3 sm:px-10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/media/${encodeURIComponent(selected.cover_media_id)}`}
                        alt={selected.title}
                        className="block h-auto max-h-[520px] w-full max-w-full rounded-2xl object-cover"
                      />
                    </div>
                  )}

                <div
                  className="
                    w-full min-w-0 max-w-full
                    px-3 py-6 sm:px-10 sm:py-12
                    [overflow-wrap:anywhere]
                    [&_img]:max-w-full
                    [&_pre]:max-w-full
                    [&_pre]:overflow-x-auto
                    [&_table]:block
                    [&_table]:max-w-full
                    [&_table]:overflow-x-auto
                  "
                >
                  <ArticleContentPreview value={selected.content} articleMode />
                </div>
              </article>
            </div>
          )}

          {/* ==========================================
              COMPARISON MODE
          ========================================== */}

          {mode === "compare" && selected.id !== article?.working_revision_id && (
            <div className="w-full min-w-0 max-w-full space-y-5">
              <p className="w-full min-w-0 rounded-xl border border-border bg-canvas p-3 text-sm leading-8 text-muted [overflow-wrap:anywhere]">
                مقایسه با آخرین نسخه کاری ذخیره‌شده در سرور انجام می‌شود. تغییرات ذخیره‌نشده
                ویرایشگر در این مقایسه لحاظ نمی‌شوند.
              </p>

              {!canCompare || !currentContent?.success ? (
                <p
                  role="alert"
                  className="w-full min-w-0 rounded-xl border border-red-300 bg-red-50 p-4 text-sm leading-8 text-red-700"
                >
                  محتوای نسخه کاری برای مقایسه کامل در دسترس نیست. صفحه را دوباره بارگذاری کنید.
                </p>
              ) : (
                <>
                  {/* ==================================
                        COMPARISON STATISTICS
                    ================================== */}

                  <div
                    className="
                        grid w-full min-w-0
                        grid-cols-1 gap-3
                        md:grid-cols-3
                        [&>div]:min-w-0
                      "
                  >
                    <div className="rounded-2xl border border-border bg-canvas p-4">
                      <p className="text-xs leading-6 text-muted">بلوک‌های اضافه‌شده</p>

                      <p className="mt-2 text-2xl font-bold text-ink">{addedBlocks}</p>
                    </div>

                    <div className="rounded-2xl border border-border bg-canvas p-4">
                      <p className="text-xs leading-6 text-muted">بلوک‌های حذف‌شده</p>

                      <p className="mt-2 text-2xl font-bold text-ink">{removedBlocks}</p>
                    </div>

                    <div className="rounded-2xl border border-border bg-canvas p-4">
                      <p className="text-xs leading-6 text-muted">بلوک‌های تغییرکرده</p>

                      <p className="mt-2 text-2xl font-bold text-ink">{modifiedBlocks}</p>
                    </div>
                  </div>

                  {/* ==================================
                        COMPARISON SUMMARY
                    ================================== */}

                  <div className="w-full min-w-0 max-w-full space-y-3 rounded-2xl border border-border p-3 sm:p-4 [overflow-wrap:anywhere]">
                    <h3 className="font-bold leading-7 text-ink">نتیجه مقایسه</h3>

                    <p className="text-sm leading-8 text-muted">
                      {changedFields.length
                        ? `فیلدهای متفاوت: ${changedFields.map(([, label]) => label).join("، ")}`
                        : "اطلاعات اصلی دو نسخه یکسان است."}
                    </p>

                    <p className="text-sm leading-7 text-muted">
                      وضعیت محتوا: {contentChanged ? "متفاوت" : "یکسان"}
                    </p>
                  </div>

                  {/* ==================================
                        CHANGED METADATA TABLE
                    ================================== */}

                  {changedFields.length > 0 && (
                    <div
                      className="
                          w-full min-w-0 max-w-full
                          overflow-x-auto
                          overscroll-x-contain
                          rounded-2xl border border-border
                        "
                    >
                      <table className="w-full min-w-[540px] text-right text-sm [overflow-wrap:anywhere]">
                        <thead className="bg-canvas">
                          <tr>
                            <th className="p-3">فیلد</th>

                            <th className="p-3">نسخه انتخاب‌شده</th>

                            <th className="p-3">نسخه کاری فعلی</th>
                          </tr>
                        </thead>

                        <tbody>
                          {changedFields.map(([key, label]) => (
                            <tr key={key} className="border-t border-border">
                              <td className="p-3 font-semibold">{label}</td>

                              <td className="max-w-[260px] break-words p-3 [overflow-wrap:anywhere]">
                                {displayValue(selected[key])}
                              </td>

                              <td className="max-w-[260px] break-words p-3 [overflow-wrap:anywhere]">
                                {displayValue(article?.draft[key])}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* ==================================
                        TWO VERSION CONTENT PREVIEWS

                        Mobile: 1 column
                        Tablet: 1 column
                        Desktop >= 1024px: 2 columns
                    ================================== */}

                  <div
                    className="
                        grid w-full min-w-0 max-w-full
                        grid-cols-1 gap-5
                        lg:grid-cols-2 lg:gap-6
                        [&>section]:min-w-0
                        [&>section]:max-w-full
                      "
                  >
                    {/* Selected historical version */}

                    <section className={comparisonPanel}>
                      <h3 className="break-words text-base font-bold leading-8 text-ink">
                        محتوای نسخه انتخاب‌شده
                      </h3>

                      <div className="w-full min-w-0 max-w-full [overflow-wrap:anywhere]">
                        <ArticleContentPreview value={selected.content} />
                      </div>
                    </section>

                    {/* Current working version */}

                    <section className={comparisonPanel}>
                      <h3 className="break-words text-base font-bold leading-8 text-ink">
                        محتوای نسخه کاری فعلی
                      </h3>

                      <div className="w-full min-w-0 max-w-full [overflow-wrap:anywhere]">
                        <ArticleContentPreview value={currentContent.data} />
                      </div>
                    </section>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
