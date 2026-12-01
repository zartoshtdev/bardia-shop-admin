"use client";

import Link from "next/link";

import {
  ArrowUpDown,
  Pencil,
} from "lucide-react";

import type {
  InventoryLotListItem,
} from "../../schemas/inventory-schema";

import type {
  InventoryLotAction,
} from "../inventory-lot-dialog";

/*
 * ==================================================
 * 09. LOT ACTIONS
 * ==================================================
 *
 * Existing behavior is preserved:
 *
 * - Adjust physical stock
 * - Edit lot metadata
 * - View lot history
 */

export function LotActions({
  lot,
  disabled,
  onAction,
}: {
  lot: InventoryLotListItem;

  disabled: boolean;

  onAction: (
    lot: InventoryLotListItem,
    mode: InventoryLotAction,
  ) => void;
}) {
  const historyUrl =
    `/inventory/history?lot_id=${encodeURIComponent(
      lot.id,
    )}`;

  return (
    <div className="flex flex-wrap gap-2">
      {/*
       * ============================================
       * 09.1. ADJUST QUANTITY
       * ============================================
       */}

      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          onAction(
            lot,
            "adjust",
          )
        }
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-brand/30 px-3 text-xs font-semibold text-brand hover:bg-brand/5 disabled:opacity-40"
      >
        <ArrowUpDown
          size={15}
          aria-hidden="true"
        />

        اصلاح تعداد
      </button>

      {/*
       * ============================================
       * 09.2. EDIT LOT
       * ============================================
       */}

      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          onAction(
            lot,
            "edit",
          )
        }
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-3 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-40"
      >
        <Pencil
          size={15}
          aria-hidden="true"
        />

        ویرایش سری
      </button>

      {/*
       * ============================================
       * 09.3. LOT HISTORY
       * ============================================
       */}

      <Link
        href={historyUrl}
        className="inline-flex min-h-10 items-center rounded-xl border border-border bg-canvas px-3 text-xs font-semibold text-ink hover:bg-surface"
      >
        تاریخچه سری
      </Link>
    </div>
  );
}
