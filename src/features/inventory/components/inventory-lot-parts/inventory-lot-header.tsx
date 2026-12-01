"use client";

import { X } from "lucide-react";

import type {
  InventoryLotListItem,
} from "../../schemas/inventory-schema";

type Props = {
  lot: InventoryLotListItem;
  busy: boolean;
  closeDialog: () => void;
};

export function InventoryLotHeader({
  lot,
  busy,
  closeDialog,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 23. HEADER
       * ============================================
       */}

      <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border bg-surface p-5">
        <div className="min-w-0">
          <h2
            id="inventory-lot-dialog-title"
            className="text-lg font-bold text-ink"
          >
            مدیریت سری موجودی
          </h2>

          <p className="mt-2 break-words text-sm font-medium text-ink">
            {lot.product_name}
          </p>

          <p
            dir="ltr"
            className="mt-1 text-right text-xs text-muted"
          >
            {lot.sku}
          </p>

          <p className="mt-1 text-xs text-muted">
            کد سری:{" "}
            <span dir="ltr">
              {lot.batch_code}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={closeDialog}
          disabled={busy}
          aria-label="بستن پنجره"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border hover:bg-canvas disabled:opacity-50"
        >
          <X
            size={19}
            aria-hidden="true"
          />
        </button>
      </header>
    </>
  );
}
