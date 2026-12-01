"use client";

import type {
  InventoryMovement,
} from "../../schemas/inventory-schema";

import {
  formatDate,
  formatNumber,
} from "../../lib/inventory-history-formatters";

/*
 * ==================================================
 * 08. MOVEMENT CARD
 * ==================================================
 *
 * A positive delta is an increase.
 * A negative delta is a decrease.
 *
 * Neither direction proves the business
 * reason without considering other fields.
 */

export function MovementCard({
  movement,
}: {
  movement: InventoryMovement;
}) {
  const increase =
    movement.delta > 0;

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">
            {increase
              ? "افزایش فیزیکی موجودی"
              : "کاهش فیزیکی موجودی"}
          </h3>

          <time
            dateTime={movement.created_at}
            className="mt-2 block text-xs text-muted"
          >
            {formatDate(
              movement.created_at,
            )}
          </time>
        </div>

        <span
          dir="ltr"
          className={`rounded-xl px-3 py-2 text-lg font-bold ${
            increase
              ? "bg-green-50 text-green-800"
              : "bg-red-50 text-red-800"
          }`}
        >
          {increase ? "+" : ""}
          {formatNumber(
            movement.delta,
          )}
        </span>
      </div>

      {/*
       * ============================================
       * 08.1. MOVEMENT REASON
       * ============================================
       */}

      <div className="mt-4 rounded-xl bg-canvas p-3">
        <p className="text-xs font-semibold text-muted">
          دلیل ثبت‌شده
        </p>

        <p className="mt-2 break-words text-sm leading-7 text-ink">
          {movement.reason}
        </p>
      </div>

      {/*
       * ============================================
       * 08.2. RELATED IDENTIFIERS
       * ============================================
       */}

      <dl className="mt-4 space-y-3 text-xs">
        <div>
          <dt className="font-semibold text-muted">
            شناسه سری
          </dt>

          <dd
            dir="ltr"
            className="mt-1 break-all text-right text-ink"
          >
            {movement.lot_id}
          </dd>
        </div>

        <div>
          <dt className="font-semibold text-muted">
            شناسه عملیات اصلاح
          </dt>

          <dd
            dir="ltr"
            className="mt-1 break-all text-right text-ink"
          >
            {movement.operation_id ??
              "ندارد"}
          </dd>
        </div>

        <div>
          <dt className="font-semibold text-muted">
            سفارش مرتبط
          </dt>

          <dd
            dir="ltr"
            className="mt-1 break-all text-right text-ink"
          >
            {movement.order_id ??
              "بدون ارتباط ثبت‌شده"}
          </dd>
        </div>
      </dl>

      {/*
       * ============================================
       * 08.3. ORDER DISPATCH NOTICE
       * ============================================
       */}

      {movement.order_id && (
        <p className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs leading-6 text-blue-900">
          این گردش به یک سفارش واقعی مرتبط
          است. جزئیات و تخصیص‌های آن را در
          مرحله مدیریت سفارش‌ها متصل می‌کنیم.
        </p>
      )}
    </article>
  );
}
