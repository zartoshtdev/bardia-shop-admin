"use client";

import { AuditChanges } from "@/shared/ui/audit-changes";

import { useEffect, useState } from "react";

import { browserApi } from "@/shared/lib/api/browser-client";
import { ApiError } from "@/shared/lib/api/api-error";

import { auditPageSchema, type AuditPage } from "@/features/audit/schemas/audit-schema";

const numbers = new Intl.NumberFormat("fa-IR");

const dates = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  dateStyle: "medium",
  timeStyle: "short",
});

const titles: Record<string, string> = {
  "order.created": "ثبت سفارش",
  "order.cancelled": "لغو سفارش",
  "order.shipped": "ارسال سفارش",
  "order.reallocated": "تخصیص مجدد موجودی",
};

type LoadState = {
  key: string;
  result: AuditPage | null;
  error: string | null;
};

export function OrderAudit({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);

  const key = `${id}:${page}:${reload}`;

  useEffect(() => {
    const controller = new AbortController();

    const params = new URLSearchParams({
      entity: "order",
      entity_id: id,
      page: String(page),
      limit: "20",
      sort: "newest",
    });

    async function load() {
      try {
        const response = await browserApi<unknown>(`/api/admin/audit?${params.toString()}`, {
          method: "GET",
          signal: controller.signal,
        });

        const parsed = auditPageSchema.safeParse(response);

        if (!parsed.success) {
          throw new ApiError({
            status: null,
            code: "INVALID_RESPONSE",
            message: "ساختار تاریخچه سفارش معتبر نیست.",
          });
        }

        if (!controller.signal.aborted) {
          setState({
            key,
            result: parsed.data,
            error: null,
          });
        }
      } catch (cause) {
        if (controller.signal.aborted) return;

        setState({
          key,
          result: null,
          error: cause instanceof ApiError ? cause.message : "دریافت تاریخچه سفارش انجام نشد.",
        });
      }
    }

    void load();

    return () => controller.abort();
  }, [id, page, reload, key]);

  const current = state?.key === key ? state : null;
  const loading = !current;
  const result = current?.result;

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">تاریخچه مدیریتی سفارش</h2>

          <p className="mt-2 text-sm text-muted">سوابق واقعی تغییر وضعیت و تخصیص موجودی سفارش</p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => setReload((value) => value + 1)}
          className="min-h-10 rounded-xl border border-border px-4 text-sm disabled:opacity-40"
        >
          تازه‌سازی تاریخچه
        </button>
      </div>

      {loading && (
        <p role="status" className="py-8 text-center text-sm text-muted">
          در حال دریافت تاریخچه...
        </p>
      )}

      {current?.error && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">{current.error}</p>

          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            className="mt-3 text-sm text-red-800 underline"
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {result?.items.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">رویدادی برای این سفارش ثبت نشده است.</p>
      )}

      {result && result.items.length > 0 && (
        <div className="mt-5 space-y-4">
          {result.items.map((event) => (
            <article key={event.id} className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-ink">{titles[event.action] ?? event.action}</h3>

                  <time dateTime={event.created_at} className="mt-2 block text-xs text-muted">
                    {dates.format(new Date(event.created_at))}
                  </time>
                </div>

                <span className="rounded-lg bg-canvas px-3 py-2 text-xs text-muted">
                  {event.actor === "shared-admin"
                    ? "مدیریت مشترک"
                    : event.actor === "guest"
                      ? "مشتری"
                      : event.actor}
                </span>
              </div>

              {event.reason && (
                <div className="mt-4 rounded-xl bg-canvas p-3">
                  <p className="text-xs font-semibold text-muted">
                    {event.action === "order.shipped" ? "توضیح ثبت‌شده ارسال" : "دلیل ثبت‌شده"}
                  </p>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-ink">
                    {event.reason}
                  </p>
                </div>
              )}

              <details className="mt-4 rounded-xl border border-border">
                <summary className="cursor-pointer p-3 text-sm font-medium">
                  مشاهده اطلاعات قبل و بعد
                </summary>

                <div className="border-t border-border p-3">
                  <AuditChanges
                    action={event.action}
                    before={event.before_value}
                    after={event.after_value}
                  />
                </div>
              </details>
            </article>
          ))}
        </div>
      )}

      {result && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-sm text-muted">
            {numbers.format(result.total)} رویداد
            {result.pages > 0 &&
              ` — صفحه ${numbers.format(result.page)} از ${numbers.format(result.pages)}`}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => setPage((value) => value - 1)}
              className="min-h-10 rounded-xl border border-border px-4 text-sm disabled:opacity-40"
            >
              قبلی
            </button>

            <button
              type="button"
              disabled={loading || page >= result.pages}
              onClick={() => setPage((value) => value + 1)}
              className="min-h-10 rounded-xl border border-border px-4 text-sm disabled:opacity-40"
            >
              بعدی
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
