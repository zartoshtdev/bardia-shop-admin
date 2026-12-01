"use client";

import type {
  PendingInventoryAdjustment,
} from "../../shared/lib/pending-inventory-adjustment";

import type {
  InventoryLotAction,
} from "../../types/inventory-lot-dialog-types";

type Props = {
  mode: InventoryLotAction;

  changeMode: (
    nextMode: InventoryLotAction,
  ) => void;

  busy: boolean;
  finished: boolean;
  pending: PendingInventoryAdjustment | null;
};

export function InventoryLotModeTabs({
  mode,
  changeMode,
  busy,
  finished,
  pending,
}: Props) {
  return (
    <>
        {/*
         * ==========================================
         * 25. OPERATION TABS
         * ==========================================
         */}

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-canvas p-1">
          <button
            type="button"
            onClick={() =>
              changeMode("adjust")
            }
            disabled={
              busy || finished
            }
            aria-pressed={
              mode === "adjust"
            }
            className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors ${
              mode === "adjust"
                ? "bg-surface text-brand shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            اصلاح تعداد
          </button>

          <button
            type="button"
            onClick={() =>
              changeMode("edit")
            }
            disabled={
              busy ||
              finished ||
              Boolean(pending)
            }
            aria-pressed={
              mode === "edit"
            }
            className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors ${
              mode === "edit"
                ? "bg-surface text-brand shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            ویرایش مشخصات
          </button>
        </div>
    </>
  );
}
