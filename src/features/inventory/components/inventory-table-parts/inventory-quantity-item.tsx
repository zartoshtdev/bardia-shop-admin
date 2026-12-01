"use client";

import {
  formatNumber,
} from "../../lib/inventory-table-formatters";

/*
 * ==================================================
 * 08. MOBILE QUANTITY
 * ==================================================
 */

export function QuantityItem({
  label,
  value,
  important = false,
}: {
  label: string;

  value: number;

  important?: boolean;
}) {
  return (
    <div className="rounded-xl bg-canvas p-3">
      <dt className="text-xs leading-6 text-muted">
        {label}
      </dt>

      <dd
        className={`mt-1 text-lg font-bold ${
          important
            ? "text-brand"
            : "text-ink"
        }`}
      >
        {formatNumber(value)}
      </dd>
    </div>
  );
}
