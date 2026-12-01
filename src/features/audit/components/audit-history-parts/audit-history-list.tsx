"use client";

import type { Dispatch, Ref, SetStateAction } from "react";

import type { AuditOverviewEvent, AuditOverviewPage } from "../../schemas/audit-overview-schema";

import { formatDate, formatNumber, getReasonText } from "./audit-formatters";

import { getActionLabel, getActorLabel, getEntityLabel } from "./audit-labels";

import { getTargetTitle } from "./audit-target-title";

import { AuditEventCard } from "./audit-event-card";

type Props = {
  historySectionRef: Ref<HTMLElement>;

  history: AuditOverviewPage | null;

  error: string | null;

  loading: boolean;

  refreshHistory: () => void;

  changePage: (nextPage: number) => void;

  setSelectedEvent: Dispatch<SetStateAction<AuditOverviewEvent | null>>;
};

export function AuditHistoryList({
  historySectionRef,
  history,
  error,
  loading,
  refreshHistory,
  changePage,
  setSelectedEvent,
}: Props) {
  return (
    <>
      {/* ===========================================
          HISTORY LIST
      =========================================== */}

      <section
        ref={historySectionRef}
        aria-busy={loading}
        className="scroll-mt-24 overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <h2 className="text-base font-bold text-ink">فهرست رویدادهای ثبت‌شده</h2>

          {history && (
            <span className="text-sm text-muted">مجموع {formatNumber(history.total)} رویداد</span>
          )}
        </header>

        {/* =======================================
            LOADING
        ======================================= */}

        {loading && (
          <div role="status" className="p-8 text-center text-sm text-muted">
            در حال دریافت رویدادهای صفحه...
          </div>
        )}

        {/* =======================================
            ERROR
        ======================================= */}

        {!loading && error && (
          <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm leading-7 text-red-800">{error}</p>

            <button
              type="button"
              onClick={refreshHistory}
              className="mt-3 min-h-10 rounded-lg border border-red-200 px-4 text-sm text-red-800"
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {/* =======================================
            EMPTY STATE
        ======================================= */}

        {!loading && !error && history && history.items.length === 0 && (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-ink">رویدادی یافت نشد.</p>

            <p className="mt-2 text-xs text-muted">فیلترها را تغییر بده یا دوباره تلاش کن.</p>
          </div>
        )}

        {/* =======================================
            RESULTS
        ======================================= */}

        {!loading && !error && history && history.items.length > 0 && (
          <>
            {/*
             * ==================================
             * MOBILE AND TABLET CARDS
             * ==================================
             *
             * Phone:
             *   One card per row.
             *
             * Tablet:
             *   One card per row.
             *
             * Large tablet / smaller laptop:
             *   Two cards when enough space.
             *
             * Desktop >= xl:
             *   Table is displayed instead.
             */}

            <div
              className={[
                "grid",
                "grid-cols-1",
                "gap-4",
                "p-4",
                "sm:gap-5",
                "sm:p-5",
                "lg:grid-cols-2",
                "xl:hidden",
              ].join(" ")}
            >
              {history.items.map((event) => (
                <AuditEventCard key={event.id} event={event} onView={setSelectedEvent} />
              ))}
            </div>

            {/*
             * ==================================
             * DESKTOP TABLE
             * ==================================
             *
             * Unchanged table layout.
             *
             * Shown only on desktop.
             */}

            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[950px] table-fixed text-right">
                <colgroup>
                  <col className="w-[180px]" />
                  <col className="w-[145px]" />
                  <col className="w-[125px]" />
                  <col className="w-[165px]" />
                  <col className="w-[155px]" />
                  <col className="w-[180px]" />
                  <col className="w-[110px]" />
                </colgroup>

                <thead className="bg-canvas text-xs text-muted">
                  <tr>
                    <th className="px-3 py-4">تاریخ و زمان</th>

                    <th className="px-3 py-4">عامل</th>

                    <th className="px-3 py-4">بخش</th>

                    <th className="px-3 py-4">عملیات</th>

                    <th className="px-3 py-4">هدف</th>

                    <th className="px-3 py-4">دلیل</th>

                    <th className="px-3 py-4">جزئیات</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {history.items.map((event) => (
                    <tr key={event.id} className="align-top hover:bg-canvas/60">
                      {/* Date */}

                      <td className="px-3 py-4">
                        <time
                          dateTime={event.created_at}
                          className="block whitespace-nowrap text-xs leading-6 text-ink"
                        >
                          {formatDate(event.created_at)}
                        </time>
                      </td>

                      {/* Actor */}

                      <td className="px-3 py-4">
                        <span className="text-xs font-semibold leading-6 text-ink">
                          {getActorLabel(event.actor)}
                        </span>
                      </td>

                      {/* Entity */}

                      <td className="px-3 py-4">
                        <span className="text-xs leading-6 text-ink">
                          {getEntityLabel(event.entity)}
                        </span>
                      </td>

                      {/* Action */}

                      <td className="px-3 py-4">
                        <span className="text-xs font-semibold leading-6 text-ink">
                          {getActionLabel(event.action, event.entity)}
                        </span>
                      </td>

                      {/* Target */}

                      <td className="px-3 py-4">
                        <span
                          dir="auto"
                          className="block break-words text-xs font-medium leading-6 text-ink"
                        >
                          {getTargetTitle(event)}
                        </span>
                      </td>

                      {/* Reason */}

                      <td className="px-3 py-4">
                        <span
                          dir="auto"
                          className="line-clamp-2 whitespace-pre-wrap break-words text-xs leading-6 text-muted [overflow-wrap:anywhere]"
                        >
                          {getReasonText(event.reason)}
                        </span>
                      </td>

                      {/* Details */}

                      <td className="px-3 py-4">
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(event)}
                          className="min-h-10 rounded-lg border border-brand/30 px-3 text-xs font-semibold text-brand"
                        >
                          مشاهده
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* =======================================
            PAGINATION
        ======================================= */}

        {!loading && !error && history && history.total > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border p-5">
            <p className="text-sm text-muted">
              صفحه {formatNumber(history.page)} از {formatNumber(history.pages)}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={history.page <= 1}
                onClick={() => changePage(history.page - 1)}
                className="min-h-10 rounded-xl border border-border px-4 text-sm text-ink disabled:opacity-40"
              >
                قبلی
              </button>

              <button
                type="button"
                disabled={history.page >= history.pages}
                onClick={() => changePage(history.page + 1)}
                className="min-h-10 rounded-xl border border-border px-4 text-sm text-ink disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          </footer>
        )}
      </section>
    </>
  );
}
