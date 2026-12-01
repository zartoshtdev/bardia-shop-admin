"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { getArticle } from "./client";
import { ArticleContentPreview } from "./content-editor";
import { articleContentSchema } from "./content";

import { getSavedPreview, PublicationRequestError } from "./publication-client";

import type { PublicationPreview } from "./publication-schema";

import type { ArticleDetail } from "./schema";

import { PublicationReferences } from "./publication-references";

function message(error: unknown) {
  if (error instanceof PublicationRequestError) {
    if (error.status === 401) {
      return "نشست مدیریت منقضی شده است؛ دوباره وارد شوید.";
    }

    if (error.status === 404) {
      return "مقاله موجود نیست یا حذف شده است.";
    }

    if (error.status === 429) {
      return "تعداد درخواست‌ها بیش از حد مجاز است.";
    }
  }

  return "دریافت پیش‌نمایش یا اعتبارسنجی ناموفق بود.";
}

export function PublicationReview({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const [detail, setDetail] = useState<ArticleDetail | null>(null);
  const [preview, setPreview] = useState<PublicationPreview | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setDetail(null);
    setPreview(null);

    void Promise.all([getArticle(id, controller.signal), getSavedPreview(id, controller.signal)])
      .then(([article, result]) => {
        if (controller.signal.aborted) return;

        setDetail(article);
        setPreview(result);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(message(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id, reload]);

  const coverId = detail?.draft.cover_media_id ?? null;

  const coverMedia = coverId ? preview?.context.media.find((media) => media.id === coverId) : null;

  const coverUrl = coverMedia?.url ?? null;
  const source = preview ? articleContentSchema.safeParse(preview.article.draft.content) : null;

  const stale = Boolean(
    detail &&
    preview &&
    (detail.version !== preview.article.version ||
      detail.working_revision_id !== preview.article.working_revision_id),
  );

  return (
    <section
      dir="rtl"
      className="w-full min-w-0 max-w-full space-y-5 overflow-x-hidden [&_img]:max-w-full [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto"
      style={{ overflowWrap: "anywhere" }}
    >
      {!embedded && (
        <header className="space-y-2">
          <Link href={`/blog/articles/${id}`} className="text-sm text-brand underline">
            بازگشت به ویرایش مقاله
          </Link>

          <h1 className="text-2xl font-bold text-ink">بازبینی پیش از انتشار</h1>
        </header>
      )}

      {loading && <p role="status">در حال دریافت پیش‌نمایش...</p>}

      {error && (
        <p role="alert" className="rounded-xl border border-red-400 p-3 text-red-700">
          {error}
        </p>
      )}

      {stale && (
        <p role="alert" className="rounded-xl border border-amber-400 p-3 text-amber-800">
          نسخه مقاله هنگام دریافت تغییر کرده است. پیش از انتشار، اطلاعات را دوباره بارگذاری کنید.
        </p>
      )}

      <button
        type="button"
        className="min-h-10 rounded-xl border border-border px-4 py-2 text-sm disabled:opacity-50"
        disabled={loading}
        onClick={() => setReload((n) => n + 1)}
      >
        بارگذاری آخرین نسخه سرور
      </button>

      {detail && preview && !stale && (
        <>
          <section className="rounded-2xl border border-rose-100 bg-white p-5 sm:p-7">
            <h2 className="mb-5 text-lg font-extrabold text-ink">اطلاعات مقاله و سئو</h2>

            <div className="grid min-w-0 gap-5 sm:grid-cols-2 [&>*]:min-w-0">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted">شماره نسخه مقاله</p>

                <p className="inline-flex min-h-9 items-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-1 text-sm font-extrabold text-rose-800">
                  نسخه {detail.version.toLocaleString("fa-IR")}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted">عنوان مقاله</p>

                <p className="font-bold text-ink">{detail.draft.title}</p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted">عنوان سئو</p>

                <p className="font-bold text-ink">{detail.draft.seo_title || "ثبت نشده"}</p>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <p className="text-xs font-semibold text-muted">توضیحات سئو</p>

                <p className="text-sm leading-8 text-ink">
                  {detail.draft.seo_description || "ثبت نشده"}
                </p>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <p className="text-xs font-semibold text-muted">خلاصه مقاله</p>

                <p className="text-sm leading-8 text-ink">{detail.draft.excerpt || "ثبت نشده"}</p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="overflow-hidden rounded-[28px] border border-rose-100 bg-white shadow-sm">
              {coverUrl ? (
                <div className="relative overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt={detail.draft.title}
                    loading="lazy"
                    className="block max-h-[500px] h-auto w-full max-w-full object-cover"
                  />
                </div>
              ) : coverId ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-4 bg-gradient-to-br from-amber-50 via-white to-rose-50 px-6 py-12 text-center">
                  <div
                    aria-hidden="true"
                    className="flex h-16 w-16 items-center justify-center rounded-3xl border border-amber-200 bg-white text-3xl text-amber-600 shadow-sm"
                  >
                    !
                  </div>

                  <p className="text-lg font-extrabold text-slate-800">
                    تصویر مقاله قابل نمایش نیست
                  </p>

                  <p className="max-w-md text-sm leading-8 text-slate-500">
                    برای این مقاله تصویر ثبت شده است، اما آدرس آن در اطلاعات رسانه‌ای پیش‌نمایش سرور
                    وجود ندارد.
                  </p>
                </div>
              ) : (
                <div className="relative flex min-h-72 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-rose-50 via-white to-pink-50 px-6 py-14 text-center">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-rose-100/70 blur-3xl" />

                  <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-pink-100/70 blur-3xl" />

                  <div className="relative flex flex-col items-center gap-4">
                    <div
                      aria-hidden="true"
                      className="flex h-20 w-20 items-center justify-center rounded-[26px] border border-rose-200 bg-white text-4xl text-rose-400 shadow-lg shadow-rose-100/70"
                    >
                      ◇
                    </div>

                    <p className="text-xl font-extrabold text-slate-800">مقاله عکسی ندارد</p>

                    <p className="max-w-md text-sm leading-8 text-slate-500">
                      برای این مقاله هنوز تصویر شاخصی ثبت نشده است.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
          <section
            className="w-full min-w-0 max-w-full space-y-3 [overflow-wrap:anywhere] [&_img]:max-w-full [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto"
            style={{ overflowWrap: "anywhere" }}
          >
            <h2 className="font-semibold">پیش‌نمایش محتوای ذخیره‌شده</h2>

            {source?.success ? (
              <ArticleContentPreview value={source.data} articleMode />
            ) : (
              <p role="alert" className="text-red-700">
                ساختار محتوا معتبر نیست؛ نمایش متوقف شد.
              </p>
            )}
          </section>

          <PublicationReferences context={preview.context} />
        </>
      )}
    </section>
  );
}
