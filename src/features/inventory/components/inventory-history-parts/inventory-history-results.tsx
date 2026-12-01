"use client";

import type {
  Dispatch,
  SetStateAction,
} from "react";

import type {
  InventoryMovementsResponse,
} from "../../schemas/inventory-schema";

import type {
  InventoryAuditResponse,
} from "../../schemas/inventory-history-schema";

import type {
  HistoryData,
  LoadState,
  ParsedQuery,
} from "../../types/inventory-history-types";

import {
  formatDate,
  formatNumber,
} from "../../lib/inventory-history-formatters";

import {
  MovementCard,
} from "./inventory-movement-card";

import {
  AuditCard,
} from "./inventory-audit-card";

type Props = {
  loading: boolean;

  pageResult:
    | InventoryMovementsResponse
    | InventoryAuditResponse
    | null;

  currentState: LoadState | null;

  parsedQuery: ParsedQuery;

  data: HistoryData | null;

  error: string | null;

  setReloadVersion: Dispatch<
    SetStateAction<number>
  >;

  updateQuery: (
    changes: Record<string, string | null>,
  ) => void;
};

export function InventoryHistoryResults({
  loading,
  pageResult,
  currentState,
  parsedQuery,
  data,
  error,
  setReloadVersion,
  updateQuery,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 25. HISTORY RESULTS
       * ============================================
       */}

      <section
        aria-busy={loading}
        className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-bold text-ink">
              {parsedQuery.tab === "movements"
                ? "فهرست گردش موجودی"
                : "رویدادهای مدیریتی"}
            </h2>

            <p className="mt-2 text-xs text-muted">
              {pageResult
                ? `تعداد کل رویدادهای مطابق فیلتر: ${formatNumber(
                    pageResult.total,
                  )}`
                : "در انتظار دریافت اطلاعات"}
            </p>
          </div>

          {currentState?.loadedAt && (
            <time className="text-xs text-muted">
              آخرین دریافت موفق:{" "}
              {formatDate(
                new Date(
                  currentState.loadedAt,
                ).toISOString(),
              )}
            </time>
          )}
        </div>

        {/*
         * ==========================================
         * 25.1. LOADING
         * ==========================================
         */}

        {loading && (
          <p
            role="status"
            className="py-10 text-center text-sm text-muted"
          >
            در حال دریافت تاریخچه واقعی
            از سرور...
          </p>
        )}

        {/*
         * ==========================================
         * 25.2. ERROR
         * ==========================================
         */}

        {error && (
          <div
            role="alert"
            className="my-5 space-y-3 rounded-xl border border-red-200 bg-red-50 p-4"
          >
            <p className="text-sm text-red-800">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                setReloadVersion(
                  (value) => value + 1,
                )
              }
              className="min-h-10 rounded-lg border border-red-200 px-4 text-sm text-ink"
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {/*
         * ==========================================
         * 25.3. EMPTY RESULT
         * ==========================================
         */}

        {pageResult &&
          pageResult.items.length === 0 && (
            <div className="space-y-3 py-10 text-center">
              <p className="text-sm text-muted">
                {pageResult.total === 0
                  ? "رویدادی مطابق فیلتر پیدا نشد."
                  : "در این صفحه رویدادی وجود ندارد."}
              </p>

              {pageResult.total > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    updateQuery({
                      page: "1",
                    })
                  }
                  className="min-h-10 rounded-xl border border-border px-4 text-sm text-ink"
                >
                  بازگشت به صفحه اول
                </button>
              )}
            </div>
          )}

        {/*
         * ==========================================
         * 25.4. MOVEMENTS
         * ==========================================
         */}

        {data?.tab === "movements" &&
          data.response.items.length >
            0 && (
            <div className="grid gap-4 py-5 lg:grid-cols-2">
              {data.response.items.map(
                (movement) => (
                  <MovementCard
                    key={movement.id}
                    movement={movement}
                  />
                ),
              )}
            </div>
          )}

        {/*
         * ==========================================
         * 25.5. AUDIT EVENTS
         * ==========================================
         */}

        {data?.tab === "audit" &&
          data.response.items.length >
            0 && (
            <div className="grid gap-4 py-5 lg:grid-cols-2">
              {data.response.items.map(
                (record) => (
                  <AuditCard
                    key={record.id}
                    record={record}
                  />
                ),
              )}
            </div>
          )}

        {/*
         * ==========================================
         * 25.6. PAGINATION
         * ==========================================
         */}

        {pageResult && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
            <p className="text-sm text-muted">
              {pageResult.pages === 0
                ? "نتیجه‌ای برای نمایش وجود ندارد."
                : `صفحه ${formatNumber(
                    pageResult.page,
                  )} از ${formatNumber(
                    pageResult.pages,
                  )}`}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={
                  loading ||
                  pageResult.page <= 1
                }
                onClick={() =>
                  updateQuery({
                    page: String(
                      pageResult.page - 1,
                    ),
                  })
                }
                className="min-h-10 rounded-xl border border-border px-4 text-sm text-ink disabled:opacity-40"
              >
                قبلی
              </button>

              <button
                type="button"
                disabled={
                  loading ||
                  pageResult.pages === 0 ||
                  pageResult.page >=
                    pageResult.pages
                }
                onClick={() =>
                  updateQuery({
                    page: String(
                      pageResult.page + 1,
                    ),
                  })
                }
                className="min-h-10 rounded-xl border border-border px-4 text-sm text-ink disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
