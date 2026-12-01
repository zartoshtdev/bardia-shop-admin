"use client";

import type { AuditOverviewEvent } from "../../schemas/audit-overview-schema";

import { getActionLabel, getActorLabel, getEntityLabel } from "./audit-labels";

import { formatDate, getReasonText } from "./audit-formatters";

import { getTargetTitle } from "./audit-target-title";

/*
 * ==================================================
 * 18. RESPONSIVE AUDIT CARD
 * ==================================================
 *
 * NEW MOBILE / TABLET DESIGN
 *
 * Each card has seven labeled rows.
 *
 * Right side: field label
 * Left side: field value
 *
 * The same information as the desktop
 * table is displayed.
 */

export function AuditEventCard({
  event,
  onView,
}: {
  event: AuditOverviewEvent;
  onView: (event: AuditOverviewEvent) => void;
}) {
  /*
   * A fixed but responsive label column.
   *
   * On narrow phones:
   *   92px label + remaining space value.
   *
   * On wider screens:
   *   126px label + remaining space value.
   */

  const rowClassName = [
    "grid",
    "grid-cols-[92px_minmax(0,1fr)]",
    "items-start",
    "gap-x-3",
    "px-4",
    "py-3.5",
    "sm:grid-cols-[126px_minmax(0,1fr)]",
    "sm:gap-x-5",
    "sm:px-5",
  ].join(" ");

  const labelClassName = ["text-xs", "font-medium", "leading-7", "text-muted", "sm:text-sm"].join(
    " ",
  );

  const valueClassName = [
    "min-w-0",
    "text-sm",
    "font-medium",
    "leading-7",
    "text-ink",
    "break-words",
    "[overflow-wrap:anywhere]",
  ].join(" ");

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      {/*
       * Small card header.
       *
       * This helps visually separate each
       * event from the next one.
       */}

      <header className="flex items-center justify-between gap-3 border-b border-border bg-canvas/60 px-4 py-3 sm:px-5">
        <h3 className="min-w-0 text-sm font-bold text-ink">
          {getActionLabel(event.action, event.entity)}
        </h3>

        <span className="shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-muted">
          {getEntityLabel(event.entity)}
        </span>
      </header>

      {/*
       * Seven labeled rows.
       *
       * Every row has exactly two cells:
       * dt = column name
       * dd = column value
       */}

      <dl className="divide-y divide-border">
        {/* 01. Date */}

        <div className={rowClassName}>
          <dt className={labelClassName}>تاریخ و زمان</dt>

          <dd className={valueClassName}>
            <time dateTime={event.created_at} className="block">
              {formatDate(event.created_at)}
            </time>
          </dd>
        </div>

        {/* 02. Actor */}

        <div className={rowClassName}>
          <dt className={labelClassName}>عامل</dt>

          <dd className={valueClassName}>{getActorLabel(event.actor)}</dd>
        </div>

        {/* 03. Entity */}

        <div className={rowClassName}>
          <dt className={labelClassName}>بخش</dt>

          <dd className={valueClassName}>{getEntityLabel(event.entity)}</dd>
        </div>

        {/* 04. Action */}

        <div className={rowClassName}>
          <dt className={labelClassName}>عملیات</dt>

          <dd className={valueClassName}>{getActionLabel(event.action, event.entity)}</dd>
        </div>

        {/* 05. Target */}

        <div className={rowClassName}>
          <dt className={labelClassName}>هدف</dt>

          <dd className={valueClassName}>
            <bdi
              dir="auto"
              className="block whitespace-normal break-words [overflow-wrap:anywhere]"
            >
              {getTargetTitle(event)}
            </bdi>
          </dd>
        </div>

        {/* 06. Reason */}

        <div className={rowClassName}>
          <dt className={labelClassName}>دلیل</dt>

          <dd className="min-w-0 text-sm leading-7 text-ink">
            <bdi
              dir="auto"
              className="block whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
            >
              {getReasonText(event.reason)}
            </bdi>
          </dd>
        </div>

        {/* 07. Details */}

        <div className={rowClassName}>
          <dt className={labelClassName}>جزئیات</dt>

          <dd className="min-w-0">
            <button
              type="button"
              onClick={() => onView(event)}
              className={[
                "inline-flex",
                "min-h-10",
                "items-center",
                "justify-center",
                "rounded-xl",
                "border border-brand/30",
                "bg-brand/5",
                "px-4",
                "text-xs",
                "font-semibold",
                "text-brand",
                "transition-colors",
                "hover:bg-brand/10",
                "focus-visible:outline",
                "focus-visible:outline-2",
                "focus-visible:outline-offset-2",
                "focus-visible:outline-brand",
              ].join(" ")}
            >
              مشاهده جزئیات
            </button>
          </dd>
        </div>
      </dl>
    </article>
  );
}
