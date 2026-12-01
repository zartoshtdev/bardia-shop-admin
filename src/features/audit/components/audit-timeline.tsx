"use client";

import { AuditChanges } from "@/shared/ui/audit-changes";

import { useEffect, useState } from "react";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

import { ApiError } from "@/shared/lib/api/api-error";

import { getAuditHistory } from "../api/audit-api";

import type { AuditEntity, AuditEvent, AuditPage } from "../schemas/audit-schema";

type AuditTimelineProps = {
  entity: AuditEntity;
  entityId: string;
};

const ACTION_LABELS: Record<string, string> = {
  created: "ایجاد",
  updated: "ویرایش",
  deleted: "حذف",
};

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "نشست مدیر معتبر نیست. دوباره وارد شوید.";
    }

    if (error.status === 429) {
      return "تعداد درخواست‌ها بیش از حد مجاز است.";
    }

    if (error.status === 404) {
      return "اطلاعات تاریخچه پیدا نشد.";
    }
  }

  return "دریافت تاریخچه با مشکل مواجه شد.";
}

function AuditEventCard({ event }: { event: AuditEvent }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h4 className="font-semibold text-ink">{ACTION_LABELS[event.action] ?? event.action}</h4>

          <p className="text-xs text-muted">عامل عملیات: {event.actor}</p>
        </div>

        <time dateTime={event.created_at} className="text-xs text-muted">
          {new Date(event.created_at).toLocaleString("fa-IR")}
        </time>
      </div>

      {event.reason && (
        <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm leading-7 text-amber-900">
          <strong>دلیل عملیات:</strong> {event.reason}
        </div>
      )}

      <details className="mt-4 rounded-lg border border-border">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-ink">
          مشاهده جزئیات تغییر
        </summary>

        <div className="border-t border-border p-4">
          <AuditChanges
            action={event.action}
            before={event.before_value}
            after={event.after_value}
          />
        </div>
      </details>
    </article>
  );
}

export function AuditTimeline({ entity, entityId }: AuditTimelineProps) {
  const [page, setPage] = useState(1);

  const [history, setHistory] = useState<AuditPage | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);

    void getAuditHistory({
      entity,
      entity_id: entityId,
      page,
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setHistory(result);
      })
      .catch((caught: unknown) => {
        if (!active) {
          return;
        }

        setError(getErrorMessage(caught));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [entity, entityId, page, revision]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-bold text-ink">رویدادهای ثبت‌شده</h3>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRevision((current) => current + 1)}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
        >
          <RefreshCw size={15} aria-hidden="true" />
          بازخوانی تاریخچه
        </button>
      </div>

      {loading ? (
        <p role="status" className="rounded-xl bg-canvas p-8 text-center text-sm text-muted">
          در حال دریافت تاریخچه...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      ) : !history || history.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-canvas p-8 text-center text-sm text-muted">
          رویدادی برای این مورد ثبت نشده است.
        </div>
      ) : (
        <>
          <p className="text-xs text-muted">
            تعداد کل رویدادها: {history.total.toLocaleString("fa-IR")}
          </p>

          <div className="space-y-3">
            {history.items.map((event) => (
              <AuditEventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}

      {!loading && !error && history && history.pages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-border px-3 text-sm text-ink disabled:opacity-40"
          >
            <ChevronRight size={16} aria-hidden="true" />
            قبلی
          </button>

          <span className="text-xs text-muted">
            صفحه {page.toLocaleString("fa-IR")} از {history.pages.toLocaleString("fa-IR")}
          </span>

          <button
            type="button"
            disabled={page >= history.pages}
            onClick={() => setPage((current) => current + 1)}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-border px-3 text-sm text-ink disabled:opacity-40"
          >
            بعدی
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
