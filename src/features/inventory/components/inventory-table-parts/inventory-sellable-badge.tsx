"use client";

/*
 * ==================================================
 * 07. SELLABLE BADGE
 * ==================================================
 *
 * This represents lot.sellable only.
 *
 * It does not mean the parent product or
 * variant is necessarily purchasable.
 */

export function SellableBadge({
  sellable,
}: {
  sellable: boolean;
}) {
  return (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-medium ${
        sellable
          ? "bg-green-50 text-green-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      {sellable
        ? "فروش مجاز"
        : "فروش متوقف"}
    </span>
  );
}
