"use client";

import type {
  ExpiryBadgeProps,
} from "../../types/inventory-table-types";

/*
 * ==================================================
 * 06. EXPIRY BADGE
 * ==================================================
 *
 * Important:
 *
 * The badge is calculated independently
 * from the selected table filter.
 *
 * Backend rules:
 *
 * expired:
 *   expires_on < Tehran today
 *
 * near:
 *   on_hand > 0
 *   and today <= expires_on <= warningUntil
 *
 * No physical stock:
 *   no near-expiry warning
 */

export function ExpiryBadge({
  lot,
  today,
  warningUntil,
  settingsFailed,
}: ExpiryBadgeProps) {
  /*
   * ----------------------------------------------
   * 06.1. EXPIRED
   * ----------------------------------------------
   */

  if (
    lot.expires_on < today
  ) {
    return (
      <span className="inline-flex rounded-lg bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
        منقضی‌شده
      </span>
    );
  }

  /*
   * ----------------------------------------------
   * 06.2. ZERO PHYSICAL STOCK
   * ----------------------------------------------
   *
   * Zero-stock lots do not generate
   * near-expiry warnings in the backend.
   */

  if (
    lot.on_hand === 0
  ) {
    return (
      <span className="inline-flex rounded-lg bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
        منقضی نشده
      </span>
    );
  }

  /*
   * ----------------------------------------------
   * 06.3. SETTINGS NOT LOADED
   * ----------------------------------------------
   *
   * Do not incorrectly show "Not expired"
   * while warning settings are unknown.
   */

  if (
    warningUntil === null
  ) {
    return (
      <span className="inline-flex rounded-lg bg-canvas px-2.5 py-1 text-xs font-medium text-muted">
        {settingsFailed
          ? "وضعیت نامشخص"
          : "در حال بررسی..."}
      </span>
    );
  }

  /*
   * ----------------------------------------------
   * 06.4. NEAR EXPIRY
   * ----------------------------------------------
   */

  if (
    lot.expires_on <= warningUntil
  ) {
    return (
      <span className="inline-flex rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
        نزدیک انقضا
      </span>
    );
  }

  /*
   * ----------------------------------------------
   * 06.5. NOT EXPIRED
   * ----------------------------------------------
   */

  return (
    <span className="inline-flex rounded-lg bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
      منقضی نشده
    </span>
  );
}
