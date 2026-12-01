"use client";

import { useEffect, useRef, useState } from "react";

import { PublicationActionFields } from "./publication-action-fields";
import type { ArticleDetail } from "./schema";
import { PublicationReview } from "./publication-review";
import { usePublicationSnapshot } from "../hooks/use-publication-snapshot";
import { usePublicationActions } from "../hooks/use-publication-actions";

export function PublicationControls({ id }: { id: string }) {
  const {
    article,
    validation,
    loading,
    locked,
    error,
    setArticle,
    setValidation,
    setLocked,
    setError,
    reloadFromServer,
  } = usePublicationSnapshot(id);

  const [scheduleLocal, setScheduleLocal] = useState("");
  const [reason, setReason] = useState("");
  const [openDelete, setOpenDelete] = useState(false);
  const [openReview, setOpenReview] = useState(false);

  const [scheduleToast, setScheduleToast] = useState<string | null>(null);

  const scheduleIntentRef = useRef<{
    expected: string;
    beforeVersion: number;
  } | null>(null);

  const deletePanelRef = useRef<HTMLElement>(null);
  const reviewPanelRef = useRef<HTMLElement>(null);
  const { busy, run } = usePublicationActions({
    id,
    article,
    validation,
    loading,
    locked,
    scheduleLocal,
    reason,
    confirmSchedule: askScheduleConfirmation,
    setArticle,
    setValidation,
    setLocked,
    setError,
  });

  const [zone, setZone] = useState("...");

  useEffect(() => {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected) setZone(detected);
  }, []);

  // Show success only after the server-confirmed article state
  // matches the scheduling request initiated from this screen.
  useEffect(() => {
    const intent = scheduleIntentRef.current;

    if (!intent || !article) return;

    if (
      article.version > intent.beforeVersion &&
      article.scheduled_revision_id &&
      article.scheduled_at &&
      Date.parse(article.scheduled_at) === Date.parse(intent.expected)
    ) {
      const date = new Date(article.scheduled_at);

      const day = date.toLocaleDateString("fa-IR-u-ca-persian", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      const time = date.toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      });

      setScheduleToast(`انتشار مقاله برای ${day}، ساعت ${time} ثبت شد.`);

      scheduleIntentRef.current = null;
    }
  }, [article?.version, article?.scheduled_at, article?.scheduled_revision_id]);

  // A failure or a safety lock is never reported as success.
  useEffect(() => {
    if (error || locked) {
      scheduleIntentRef.current = null;
    }
  }, [error, locked]);

  // Automatically dismiss the success notification.
  useEffect(() => {
    if (!scheduleToast) return;

    const timer = window.setTimeout(() => {
      setScheduleToast(null);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [scheduleToast]);

  // Scroll after React has mounted the expanded panel.
  useEffect(() => {
    if (!openDelete && !openReview) return;

    const timer = window.setTimeout(() => {
      const panel = openDelete ? deletePanelRef.current : reviewPanelRef.current;

      panel?.scrollIntoView?.({
        behavior: "smooth",
        block: "start",
      });
    }, 100);

    return () => window.clearTimeout(timer);
  }, [openDelete, openReview]);
  const [scheduleConfirm, setScheduleConfirm] = useState<{
    when: string;
    version: number;
  } | null>(null);

  const confirmResolverRef = useRef<((approved: boolean) => void) | null>(null);

  function closeScheduleConfirm(approved: boolean) {
    const resolver = confirmResolverRef.current;

    confirmResolverRef.current = null;
    setScheduleConfirm(null);

    resolver?.(approved);
  }

  function askScheduleConfirmation(when: string, fresh: ArticleDetail): Promise<boolean> {
    if (confirmResolverRef.current) {
      return Promise.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      confirmResolverRef.current = resolve;

      setScheduleConfirm({
        when,
        version: fresh.version,
      });
    });
  }

  // Release a pending confirmation if the page unmounts.
  useEffect(() => {
    return () => {
      const resolver = confirmResolverRef.current;

      confirmResolverRef.current = null;

      resolver?.(false);
    };
  }, []);

  useEffect(() => {
    if (!scheduleConfirm) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeScheduleConfirm(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [scheduleConfirm]);

  const scheduleConfirmDate = scheduleConfirm ? new Date(scheduleConfirm.when) : null;

  const scheduleConfirmDay = scheduleConfirmDate
    ? scheduleConfirmDate.toLocaleDateString("fa-IR-u-ca-persian", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  const scheduleConfirmTime = scheduleConfirmDate
    ? scheduleConfirmDate.toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
  const canPublish = Boolean(
    article &&
    validation?.valid &&
    validation.errors.length === 0 &&
    article.status !== "archived" &&
    article.published_revision_id !== article.working_revision_id,
  );

  const disabled = busy || loading || locked || !article || !validation || article.id !== id;

  return (
    <section
      dir="rtl"
      aria-label="مدیریت وضعیت انتشار"
      className="overflow-visible rounded-[28px] border border-rose-100 bg-surface shadow-[0_20px_70px_-35px_rgba(190,24,93,0.25)]"
    >
      <div className="h-1.5 bg-gradient-to-l from-rose-500 via-pink-400 to-rose-200" />

      <div className="space-y-8 p-5 sm:p-8 lg:p-10">
        <header className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-2xl text-rose-600"
            >
              ◈
            </div>

            <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">کنترل انتشار مقاله</h1>
          </div>

          <button
            type="button"
            aria-label="بررسی مجدد وضعیت سرور"
            disabled={busy || loading}
            onClick={() => reloadFromServer(busy)}
            className="inline-flex min-h-12 items-center gap-2 rounded-2xl border-2 border-rose-200 bg-surface px-5 py-3 text-sm font-bold text-rose-700 transition-colors hover:border-rose-400 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span aria-hidden="true" className="text-xl">
              ↻
            </span>
            بررسی مجدد سرور
          </button>
        </header>
        {scheduleConfirm && (
          <div
            className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto overscroll-contain bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center sm:p-6"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeScheduleConfirm(false);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="schedule-confirm-title"
              aria-describedby="schedule-confirm-description"
              dir="rtl"
              className="relative my-auto w-full min-w-0 max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-[26px] border border-rose-100 bg-white shadow-[0_35px_100px_-20px_rgba(15,23,42,0.45)] sm:max-h-[calc(100dvh-3rem)] sm:rounded-[30px]"
            >
              <div className="h-1.5 bg-gradient-to-l from-rose-600 via-pink-400 to-rose-200" />

              <div className="min-w-0 space-y-5 p-4 sm:space-y-7 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div
                      aria-hidden="true"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-3xl text-rose-600"
                    >
                      ◷
                    </div>

                    <div className="space-y-2">
                      <h2
                        id="schedule-confirm-title"
                        className="min-w-0 break-words text-lg font-extrabold leading-8 text-slate-900 sm:text-2xl sm:leading-9"
                      >
                        تأیید نهایی زمان‌بندی انتشار
                      </h2>

                      <p
                        id="schedule-confirm-description"
                        className="text-sm leading-7 text-slate-500"
                      >
                        لطفاً تاریخ و ساعت انتشار مقاله را پیش از ثبت نهایی بررسی کنید.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="بستن تأیید زمان‌بندی"
                    onClick={() => closeScheduleConfirm(false)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-100 bg-white text-2xl text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-5 rounded-[24px] border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-pink-50 p-5 sm:p-6">
                  <div className="space-y-2 text-center">
                    <p className="text-xs font-bold text-rose-600">تاریخ انتشار مقاله</p>

                    <p className="break-words text-xl font-extrabold leading-9 text-rose-900 sm:text-2xl sm:leading-10">
                      {scheduleConfirmDay}
                    </p>
                  </div>

                  <div className="mx-auto h-px w-4/5 bg-rose-100" />

                  <div className="space-y-2 text-center">
                    <p className="text-xs font-bold text-rose-600">ساعت انتشار</p>

                    <p className="text-2xl font-black text-slate-900 sm:text-3xl">
                      {scheduleConfirmTime}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <span className="rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-800">
                      نسخه {scheduleConfirm.version.toLocaleString("fa-IR")}
                    </span>

                    <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">
                      منطقه زمانی دستگاه: {zone}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4">
                  <p className="text-sm leading-8 text-amber-900">
                    با تأیید این عملیات، نسخه کاری ذخیره‌شده مقاله برای تاریخ و ساعت بالا زمان‌بندی
                    می‌شود.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => closeScheduleConfirm(false)}
                    className="min-h-13 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-sm font-extrabold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    انصراف
                  </button>

                  <button
                    type="button"
                    autoFocus
                    onClick={() => closeScheduleConfirm(true)}
                    className="min-h-13 rounded-2xl bg-rose-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-rose-200 transition-colors hover:bg-rose-700"
                  >
                    تأیید و ثبت زمان‌بندی
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {loading && (
          <p role="status" className="text-sm text-muted">
            در حال دریافت وضعیت سرور...
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {locked && (
          <p
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            ارسال مجدد مسدود است. ابتدا وضعیت سرور را دوباره دریافت کنید.
          </p>
        )}
        {article?.scheduled_revision_id && article.scheduled_at && (
          <div
            role="status"
            className="relative overflow-hidden rounded-3xl border border-rose-200 bg-gradient-to-l from-rose-50 via-pink-50 to-white p-5 sm:p-7"
          >
            <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-rose-200/50 blur-3xl" />

            <div className="relative flex flex-wrap items-center justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs font-bold text-rose-600">انتشار برنامه‌ریزی شده</p>

                <p className="text-xl font-extrabold text-rose-900 sm:text-2xl">
                  {new Date(article.scheduled_at).toLocaleDateString("fa-IR-u-ca-persian", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>

                <p className="text-sm font-bold text-rose-800">
                  ساعت{" "}
                  {new Date(article.scheduled_at).toLocaleTimeString("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <span className="rounded-full border border-rose-200 bg-white px-5 py-2 text-xs font-bold text-rose-700">
                در انتظار انتشار
              </span>
            </div>
          </div>
        )}
        {scheduleToast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-3 left-3 right-3 z-[100] mx-auto max-h-[min(65dvh,22rem)] max-w-xl overflow-y-auto overscroll-contain animate-in fade-in slide-in-from-bottom-4 duration-300 sm:bottom-6 sm:left-auto sm:right-6"
          >
            <div className="flex items-start gap-4 rounded-3xl border border-emerald-200 bg-white p-5 shadow-[0_20px_60px_-15px_rgba(16,185,129,0.35)]">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-2xl font-bold text-emerald-700"
              >
                ✓
              </span>

              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-extrabold text-emerald-900">زمان‌بندی با موفقیت ثبت شد</p>

                <p className="text-sm leading-8 text-slate-700">{scheduleToast}</p>
              </div>

              <button
                type="button"
                aria-label="بستن اعلان زمان‌بندی"
                onClick={() => setScheduleToast(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>
          </div>
        )}
        {article?.schedule_error && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            خطای زمان‌بندی: {article.schedule_error.message}
          </p>
        )}
        <PublicationActionFields
          article={article}
          validation={validation}
          disabled={Boolean(disabled)}
          canPublish={canPublish}
          scheduleLocal={scheduleLocal}
          setScheduleLocal={setScheduleLocal}
          reason={reason}
          setReason={setReason}
          zone={zone}
          run={(action) => {
            if (
              action === "schedule" &&
              article &&
              scheduleLocal &&
              Number.isFinite(Date.parse(scheduleLocal))
            ) {
              scheduleIntentRef.current = {
                expected: new Date(scheduleLocal).toISOString(),
                beforeVersion: article.version,
              };

              setScheduleToast(null);
            } else {
              scheduleIntentRef.current = null;
            }

            void run(action);
          }}
        />
        <div className="grid gap-4 border-t border-rose-100 pt-8 sm:grid-cols-2">
          <button
            type="button"
            aria-expanded={openDelete}
            onClick={() => {
              setOpenDelete((value) => !value);
              setOpenReview(false);
            }}
            className={[
              "min-h-16 rounded-2xl border-2 px-6 py-4",
              "text-sm font-extrabold transition-all",
              openDelete
                ? "border-red-400 bg-red-50 text-red-800"
                : "border-red-100 bg-white text-red-700 hover:border-red-300 hover:bg-red-50",
            ].join(" ")}
          >
            حذف مقاله
          </button>

          <button
            type="button"
            aria-expanded={openReview}
            onClick={() => {
              setOpenReview((value) => !value);
              setOpenDelete(false);
            }}
            className={[
              "min-h-16 rounded-2xl border-2 px-6 py-4",
              "text-sm font-extrabold transition-all",
              openReview
                ? "border-rose-400 bg-rose-50 text-rose-800"
                : "border-rose-100 bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50",
            ].join(" ")}
          >
            بررسی پیش از انتشار
          </button>
        </div>
        {openDelete && (
          <section
            ref={deletePanelRef}
            className="scroll-mt-8 space-y-5 rounded-3xl border border-red-200 bg-red-50/60 p-5 sm:p-7"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-extrabold text-red-900">حذف مقاله</h2>

                <button
                  type="button"
                  aria-label="بستن بخش حذف مقاله"
                  title="بستن"
                  onClick={() => setOpenDelete(false)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white text-xl font-bold text-red-600 transition-colors hover:border-red-400 hover:bg-red-100 focus:outline-none focus:ring-4 focus:ring-red-100"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <p className="text-sm leading-8 text-red-800">
                برای حذف مقاله، دلیل آن را وارد کنید. این عملیات نیازمند تأیید نهایی است.
              </p>
            </div>

            <label className="block space-y-3">
              <span className="text-sm font-bold text-red-900">دلیل حذف مقاله (اجباری)</span>

              <textarea
                aria-label="دلیل حذف مقاله"
                required
                minLength={1}
                maxLength={1000}
                rows={4}
                value={reason}
                disabled={Boolean(disabled)}
                onChange={(event) => setReason(event.target.value)}
                placeholder="دلیل حذف این مقاله را بنویسید..."
                className="w-full resize-y rounded-2xl border border-red-200 bg-white p-4 text-sm leading-8 text-slate-800 outline-none focus:border-red-400 focus:ring-4 focus:ring-red-100 disabled:opacity-40"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-red-700">
                {reason.trim().length.toLocaleString("fa-IR")}
                {" / "}
                ۱۰۰۰ نویسه
              </span>

              <button
                type="button"
                disabled={
                  Boolean(disabled) ||
                  article?.status === "published" ||
                  Boolean(article?.scheduled_revision_id) ||
                  reason.trim().length < 1 ||
                  reason.trim().length > 1000
                }
                onClick={() => void run("delete")}
                className="min-h-12 rounded-xl bg-red-600 px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                تأیید و حذف مقاله
              </button>
            </div>
          </section>
        )}
        {openReview && (
          <section
            ref={reviewPanelRef}
            className="scroll-mt-8 w-full min-w-0 max-w-full space-y-5 overflow-x-hidden rounded-3xl border border-rose-200 bg-rose-50/40 p-4 sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-extrabold text-ink">بررسی پیش از انتشار</h2>

                <button
                  type="button"
                  aria-label="بستن بخش بررسی پیش از انتشار"
                  title="بستن"
                  onClick={() => setOpenReview(false)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-white text-xl font-bold text-rose-600 transition-colors hover:border-rose-400 hover:bg-rose-100 focus:outline-none focus:ring-4 focus:ring-rose-100"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <p className="mt-2 text-sm leading-8 text-muted">
                اطلاعات نسخه ذخیره‌شده و ارجاعات تأییدشده سرور در ادامه نمایش داده می‌شوند.
              </p>
            </div>

            <PublicationReview id={id} embedded />
          </section>
        )}{" "}
      </div>
    </section>
  );
}
