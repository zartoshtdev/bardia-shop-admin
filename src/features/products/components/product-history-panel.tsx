"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  getProductHistory,
  type ProductAuditPage,
} from "../api/product-insights-api";

type Props = {
  productId: string;

  refreshKey: number;
};

const actionLabels: Record<
  string,
  string
> = {
  created: "ایجاد محصول",

  updated: "ویرایش محصول",

  archived: "آرشیو محصول",

  deleted: "حذف محصول",
};

function formatTime(
  value: string,
): string {
  const date = new Date(value);

  if (
    Number.isNaN(date.getTime())
  ) {
    return "نامشخص";
  }

  return new Intl.DateTimeFormat(
    "fa-IR",
    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Asia/Tehran",
    },
  ).format(date);
}

export function ProductHistoryPanel({
  productId,
  refreshKey,
}: Props) {
  const [page, setPage] =
    useState(1);

  const [result, setResult] =
    useState<ProductAuditPage | null>(
      null,
    );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(
      null,
    );

  const [retry, setRetry] =
    useState(0);

  useEffect(() => {
    const controller =
      new AbortController();

    let active = true;

    setLoading(true);
    setError(null);
    setResult(null);

    void getProductHistory(
      productId,
      page,
      controller.signal,
    ).then(
      (data) => {
        if (!active) {
          return;
        }

        setResult(data);
        setLoading(false);
      },

      (cause: unknown) => {
        if (
          !active ||
          controller.signal.aborted
        ) {
          return;
        }

        if (
          cause instanceof ApiError &&
          cause.status === 401
        ) {
          window.location.replace(
            "/login",
          );

          return;
        }

        setError(
          "دریافت تاریخچه محصول ناموفق بود.",
        );

        setLoading(false);
      },
    );

    return () => {
      active = false;

      controller.abort();
    };
  }, [
    productId,
    page,
    refreshKey,
    retry,
  ]);

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">
            تاریخچه محصول
          </h2>

          <p className="mt-1 text-xs leading-6 text-muted">
            این بخش فقط رویدادهای خود
            محصول را نشان می‌دهد.
            تاریخچه سری‌های انبار و
            آپلود تصاویر جداگانه است.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() =>
            setRetry(
              (value) => value + 1,
            )
          }
          className="min-h-10 rounded-xl border border-border px-3 text-xs disabled:opacity-40"
        >
          تازه‌سازی تاریخچه
        </button>
      </div>

      {loading && (
        <p
          role="status"
          className="text-sm text-muted"
        >
          در حال دریافت تاریخچه...
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="space-y-2 text-sm text-red-700"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() =>
              setRetry(
                (value) => value + 1,
              )
            }
            className="min-h-10 rounded-xl border border-border px-3"
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {result &&
        result.items.length === 0 && (
          <p className="rounded-xl bg-canvas p-4 text-sm text-muted">
            رویدادی برای این محصول
            وجود ندارد.
          </p>
        )}

      {result &&
        result.items.length > 0 && (
          <ol className="space-y-3">
            {result.items.map(
              (event) => (
                <li
                  key={event.id}
                  className="space-y-2 rounded-xl border border-border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-sm text-ink">
                      {actionLabels[
                        event.action
                      ] ?? event.action}
                    </strong>

                    <time
                      className="text-xs text-muted"
                      dateTime={
                        event.created_at
                      }
                    >
                      {formatTime(
                        event.created_at,
                      )}
                    </time>
                  </div>

                  <p className="text-xs text-muted">
                    ثبت‌کننده:{" "}
                    {event.actor}
                  </p>

                  {event.reason && (
                    <p className="break-words text-sm leading-7 text-ink">
                      دلیل:{" "}
                      {event.reason}
                    </p>
                  )}
                </li>
              ),
            )}
          </ol>
        )}

      {result &&
        result.pages > 1 && (
          <nav
            aria-label="صفحه‌بندی تاریخچه محصول"
            className="flex flex-wrap items-center gap-3 text-sm"
          >
            <button
              type="button"
              disabled={
                page <= 1 || loading
              }
              onClick={() =>
                setPage(
                  (value) => value - 1,
                )
              }
              className="min-h-10 rounded-xl border border-border px-4 disabled:opacity-40"
            >
              قبلی
            </button>

            <span>
              صفحه{" "}
              {new Intl.NumberFormat(
                "fa-IR",
              ).format(result.page)}
              {" از "}
              {new Intl.NumberFormat(
                "fa-IR",
              ).format(result.pages)}
            </span>

            <button
              type="button"
              disabled={
                page >= result.pages ||
                loading
              }
              onClick={() =>
                setPage(
                  (value) => value + 1,
                )
              }
              className="min-h-10 rounded-xl border border-border px-4 disabled:opacity-40"
            >
              بعدی
            </button>
          </nav>
        )}
    </section>
  );
}