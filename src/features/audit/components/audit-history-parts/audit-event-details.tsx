"use client";

import { AuditChanges } from "@/shared/ui/audit-changes";

import { useEffect, useRef } from "react";

import { createPortal } from "react-dom";

import type { AuditOverviewEvent } from "../../schemas/audit-overview-schema";

import { fieldLabels, getActionLabel, getActorLabel, getEntityLabel } from "./audit-labels";

import { formatDate, getReasonText } from "./audit-formatters";

import { getOperationIdentifier } from "./audit-event-metadata";

/*
 * ==================================================
 * 16. SNAPSHOT PANEL
 * ==================================================
 */

/*
 * ==================================================
 * 17. EVENT DETAILS PANEL
 * ==================================================
 *
 * Keep original complete JSON and reason.
 */

export function EventDetailsPanel({
  event,
  onClose,
}: {
  event: AuditOverviewEvent;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement;

    closeButtonRef.current?.focus({
      preventScroll: true,
    });

    function handleKeyDown(keyboardEvent: KeyboardEvent) {
      if (keyboardEvent.key === "Escape") {
        keyboardEvent.preventDefault();
        onClose();
      }

      if (keyboardEvent.key === "Tab") {
        keyboardEvent.preventDefault();

        closeButtonRef.current?.focus({
          preventScroll: true,
        });
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);

      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus({
          preventScroll: true,
        });
      }
    };
  }, [onClose]);

  const operationId = getOperationIdentifier(event);

  return createPortal(
    <div
      dir="rtl"
      role="presentation"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-details-title"
        className="max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-surface p-5 text-ink shadow-xl sm:p-6"
      >
        {/* Header */}

        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="audit-details-title" className="text-lg font-bold text-ink">
              جزئیات فعالیت
            </h2>

            <p className="mt-2 text-sm text-muted">
              {getActionLabel(event.action, event.entity)}
              {" — "}
              {getEntityLabel(event.entity)}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="min-h-10 shrink-0 rounded-xl border border-border px-4 text-sm text-ink hover:bg-canvas"
          >
            بستن
          </button>
        </header>

        {/* Metadata */}

        <dl className="mt-6 grid gap-4 rounded-xl bg-canvas p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">تاریخ و زمان</dt>

            <dd className="mt-2 font-semibold text-ink">
              <time dateTime={event.created_at}>{formatDate(event.created_at)}</time>
            </dd>
          </div>

          <div>
            <dt className="text-muted">عامل فعالیت</dt>

            <dd className="mt-2 font-semibold text-ink">{getActorLabel(event.actor)}</dd>
          </div>

          <div>
            <dt className="text-muted">بخش مربوطه</dt>

            <dd className="mt-2 font-semibold text-ink">{getEntityLabel(event.entity)}</dd>
          </div>

          <div>
            <dt className="text-muted">نوع عملیات</dt>

            <dd className="mt-2 font-semibold text-ink">
              {getActionLabel(event.action, event.entity)}
            </dd>
          </div>
        </dl>

        {/* Operation ID */}

        {operationId && (
          <section className="mt-5 rounded-xl border border-border p-4">
            <h3 className="text-sm font-bold text-ink">شناسه عملیات</h3>

            <p
              dir="ltr"
              className="mt-3 break-all rounded-lg bg-canvas p-3 text-left font-mono text-xs leading-7 text-ink"
            >
              {operationId}
            </p>
          </section>
        )}

        {/* Reason */}

        <section className="mt-5 rounded-xl border border-border p-4">
          <h3 className="text-sm font-bold text-ink">دلیل ثبت‌شده</h3>

          <p
            dir="auto"
            className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-muted [overflow-wrap:anywhere]"
          >
            {getReasonText(event.reason)}
          </p>
        </section>

        {/* Before / After */}

        <div className="mt-5">
          <AuditChanges
            action={event.action}
            hideWhenEmpty
            before={event.before_value}
            after={event.after_value}
            labels={fieldLabels}
          />
        </div>

        <p className="mt-5 text-xs leading-7 text-muted">
          این اطلاعات از تاریخچه ثبت‌شده دریافت شده‌اند و فقط برای مشاهده هستند.
        </p>
      </section>
    </div>,
    document.body,
  );
}
