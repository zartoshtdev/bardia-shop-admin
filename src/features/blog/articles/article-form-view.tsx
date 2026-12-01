"use client";

import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";

import Link from "next/link";
import { ArticleContentEditor } from "./content-editor";
import { ArticleMetadataFields } from "./article-metadata-fields";

import { payloadOf, type Fields, type SaveStatus } from "./article-form-utils";

import type { ArticleContent } from "./content";
import type { ArticleDetail } from "./schema";
import { t } from "./copy";

type Props = {
  id?: string;
  article: ArticleDetail | null;
  fields: Fields;
  content: ArticleContent;

  loading: boolean;
  busy: boolean;
  error: string;
  saved: boolean;
  uncertainCreate: boolean;

  saveStatus: SaveStatus;
  serverConflict: ArticleDetail | null;

  setSlugManual: Dispatch<SetStateAction<boolean>>;
  setContent: Dispatch<SetStateAction<ArticleContent>>;

  change: (patch: Partial<Fields>) => void;
  changeTitle: (value: string) => void;
  markDirty: () => void;

  submit: (event?: FormEvent<HTMLFormElement>, mode?: "manual" | "auto") => Promise<void>;

  reviewServer: () => Promise<void>;
  reapplyLocal: () => void;
  acceptServerVersion: () => void;
};

export function ArticleFormView({
  id,
  article,
  fields,
  content,
  loading,
  busy,
  error,
  saved,
  uncertainCreate,
  saveStatus,
  serverConflict,
  setSlugManual,
  setContent,
  change,
  changeTitle,
  markDirty,
  submit,
  reviewServer,
  reapplyLocal,
  acceptServerVersion,
}: Props) {
  const [coverUploading, setCoverUploading] = useState(false);

  if (loading) {
    return (
      <p dir="rtl" role="status" className="p-6 text-muted">
        {t.loading}
      </p>
    );
  }

  if (id && !article) {
    return (
      <div dir="rtl" className="space-y-4 p-6">
        <p role="alert" className="text-red-700">
          {error || t.notFound}
        </p>

        <Link href="/blog/articles" className="text-brand underline">
          {t.back}
        </Link>
      </div>
    );
  }

  return (
    <main
      dir="rtl"
      className="w-full min-w-0 max-w-full space-y-6 [overflow-wrap:anywhere] [&_img]:max-w-full [&_input]:min-w-0 [&_textarea]:min-w-0 [&_p]:max-w-full [&_span]:max-w-full [&_pre]:max-w-full [&_pre]:overflow-x-auto"
    >
      <header className="space-y-4">
        <nav aria-label="ناوبری ویرایش مقاله" className="flex flex-wrap items-center gap-3">
          <Link
            href="/blog/articles"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
          >
            <span aria-hidden="true">→</span>
            فهرست مقالات
          </Link>

          <Link
            href="/blog/generation"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            تولید مقاله جدید
            <span aria-hidden="true">←</span>
          </Link>
        </nav>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-ink">{id ? "ویرایش مقاله" : t.newArticle}</h1>

          {article && (
            <p className="text-sm text-muted">
              نسخه {article.version}
              {" · "}
              وضعیت:{" "}
              {article.status === "draft"
                ? t.draft
                : article.status === "published"
                  ? t.published
                  : t.archived}
            </p>
          )}
        </div>
      </header>

      <form
        onSubmit={(event) => {
          event.preventDefault();

          if (coverUploading) return;

          void submit(event);
        }}
        className="w-full min-w-0 max-w-full space-y-6 rounded-2xl border border-border bg-surface p-3 sm:p-5 lg:p-7 [&_input]:max-w-full [&_textarea]:max-w-full [&_select]:max-w-full"
      >
        <ArticleMetadataFields
          id={id}
          busy={busy}
          fields={fields}
          change={change}
          changeTitle={changeTitle}
          setSlugManual={setSlugManual}
          onCoverUploadingChange={setCoverUploading}
        />

        <ArticleContentEditor
          value={content}
          disabled={busy && !id}
          onChange={(next) => {
            setContent(next);
            markDirty();
          }}
        />

        {id && (
          <p role="status" className="text-sm text-muted">
            {saveStatus === "dirty"
              ? "تغییرات هنوز ثبت نشده‌اند. برای ایجاد نسخه جدید، ذخیره کنید."
              : saveStatus === "saving"
                ? "در حال ذخیره تغییرات..."
                : saveStatus === "saved"
                  ? "همه تغییرات ذخیره شده‌اند."
                  : saveStatus === "invalid"
                    ? "داده‌ها نامعتبرند؛ موارد مشخص‌شده را اصلاح کنید."
                    : saveStatus === "failed"
                      ? "ذخیره انجام نشد؛ دوباره بررسی و ذخیره کنید."
                      : saveStatus === "uncertain"
                        ? "نتیجه ذخیره مشخص نیست؛ ارسال خودکار متوقف شد."
                        : "تعارض نسخه؛ پیش از ذخیره مجدد، نسخه سرور را بررسی کنید."}
          </p>
        )}

        {id && saveStatus === "uncertain" && (
          <button
            type="button"
            onClick={() => void reviewServer()}
            className="rounded-xl border border-border p-2 text-sm"
          >
            بررسی آخرین نسخه سرور (بدون حذف ویرایش من)
          </button>
        )}

        {id && saveStatus === "conflict" && (
          <section role="alert" className="space-y-3 rounded-xl border border-amber-500 p-4">
            <h2 className="font-bold">تعارض نسخه</h2>
            <p>اطلاعات محلی حذف نشده‌اند. بازنویسی بدون تأیید انجام نخواهد شد.</p>

            {!serverConflict && (
              <button
                type="button"
                onClick={() => void reviewServer()}
                className="rounded-lg border p-2 text-sm"
              >
                دریافت نسخه جدید سرور
              </button>
            )}

            {serverConflict && (
              <>
                <p>
                  نسخه سرور: {serverConflict.version}
                  {" | "}
                  نسخه بازشده: {article?.version}
                </p>

                <details>
                  <summary className="cursor-pointer">مقایسه نسخه محلی و نسخه سرور</summary>

                  <div className="mt-3 grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all text-xs">
                      {JSON.stringify({ ...payloadOf(fields), content }, null, 2)}
                    </pre>

                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all text-xs">
                      {JSON.stringify(serverConflict.draft, null, 2)}
                    </pre>
                  </div>
                </details>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={reapplyLocal}
                    className="rounded-lg border p-2 text-sm"
                  >
                    اعمال آگاهانه تغییرات من
                  </button>

                  <button
                    type="button"
                    onClick={acceptServerVersion}
                    className="rounded-lg border p-2 text-sm"
                  >
                    جایگزینی با نسخه سرور
                  </button>
                </div>
              </>
            )}
          </section>
        )}
        {error && (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        {saved && (
          <p className="text-sm text-green-700" role="status">
            {t.saved}
          </p>
        )}

        {id && article && (
          <section
            aria-label="عملیات مقاله"
            className="grid gap-3 rounded-2xl border border-border bg-canvas p-4 sm:grid-cols-2"
          >
            <Link
              href={`/blog/articles/${id}/publication`}
              onClick={(event) => {
                if (saveStatus !== "saved" || busy) {
                  event.preventDefault();
                  window.alert("برای تنظیم انتشار ابتدا تغییرات را ذخیره و نسخه جدید را ثبت کنید.");
                }
              }}
              className="rounded-xl border border-brand px-4 py-3 text-center text-sm font-semibold text-brand transition-colors hover:bg-surface"
            >
              تنظیم انتشار
            </Link>

            <Link
              href={`/blog/articles/${id}/revisions`}
              className="rounded-xl border border-border px-4 py-3 text-center text-sm font-semibold text-ink transition-colors hover:bg-surface"
            >
              تاریخچه و نسخه‌ها
            </Link>
          </section>
        )}

        <button
          type="submit"
          disabled={
            coverUploading ||
            busy ||
            uncertainCreate ||
            Boolean(serverConflict) ||
            saveStatus === "uncertain" ||
            saveStatus === "conflict"
          }
          className="min-h-11 rounded-xl bg-brand px-6 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {coverUploading ? "در حال آپلود تصویر..." : busy ? t.saving : t.save}
        </button>
      </form>
    </main>
  );
}
