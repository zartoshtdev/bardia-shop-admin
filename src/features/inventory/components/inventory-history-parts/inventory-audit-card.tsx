"use client";

import { AuditChanges } from "@/shared/ui/audit-changes";

import type { InventoryAuditRecord } from "../../schemas/inventory-history-schema";

import { getAuditActionTitle } from "../../lib/inventory-history-labels";

import { formatDate } from "../../lib/inventory-history-formatters";

/*
 * ==================================================
 * 09. AUDIT CARD
 * ==================================================
 *
 * Audit describes administrative changes.
 *
 * before_value and after_value are
 * intentionally shown as raw JSON because
 * their structure depends on the action.
 */

export function AuditCard({ record }: { record: InventoryAuditRecord }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">{getAuditActionTitle(record.action)}</h3>

          <time dateTime={record.created_at} className="mt-2 block text-xs text-muted">
            {formatDate(record.created_at)}
          </time>
        </div>

        <span className="rounded-lg bg-canvas px-3 py-2 text-xs font-medium text-ink">
          {record.actor}
        </span>
      </div>

      {/*
       * ============================================
       * 09.1. REASON
       * ============================================
       */}

      <div className="mt-4 rounded-xl bg-canvas p-3">
        <p className="text-xs font-semibold text-muted">دلیل عملیات</p>

        <p className="mt-2 break-words text-sm leading-7 text-ink">
          {record.reason ?? "دلیلی ثبت نشده است."}
        </p>
      </div>

      {/*
       * ============================================
       * 09.2. RECORD IDENTIFIERS
       * ============================================
       */}

      <dl className="mt-4 space-y-2 text-xs text-muted">
        <div>
          نوع رویداد:{" "}
          <span dir="ltr" className="inline-block text-ink">
            {record.action}
          </span>
        </div>

        <div>
          شناسه سری:{" "}
          <span dir="ltr" className="inline-block break-all text-ink">
            {record.entity_id ?? "ثبت نشده"}
          </span>
        </div>
      </dl>

      {/*
       * ============================================
       * 09.3. BEFORE / AFTER
       * ============================================
       */}

      <details className="mt-4 rounded-xl border border-border">
        <summary className="cursor-pointer p-3 text-sm font-semibold text-ink">
          مشاهده اطلاعات قبل و بعد از تغییر
        </summary>

        <div className="border-t border-border p-3">
          <AuditChanges
            action={record.action}
            creationFallbackMessage="ایجاد ثبت شده اما جزئیات دیگری برای این رویداد ثبت نشده است."
            before={record.before_value}
            after={record.after_value}
          />
        </div>
      </details>
    </article>
  );
}
