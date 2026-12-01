"use client";

import type { InventoryLotListItem } from "../../schemas/inventory-schema";

import type { InventoryLotAction } from "../inventory-lot-dialog";

import { formatExpiry, formatCreatedAt } from "../../lib/inventory-table-formatters";

import { ExpiryBadge } from "./inventory-expiry-badge";

import { SellableBadge } from "./inventory-sellable-badge";

import { QuantityItem } from "./inventory-quantity-item";

import { LotActions } from "./inventory-lot-actions";

type Props = {
  items: InventoryLotListItem[];

  disabled: boolean;

  today: string;

  warningUntil: string | null;

  expirySettingsFailed: boolean;

  openOperation: (lot: InventoryLotListItem, mode: InventoryLotAction) => void;
};

export function InventoryTableMobile({
  items,
  disabled,
  today,
  warningUntil,
  expirySettingsFailed,
  openOperation,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 18. MOBILE CARDS
       * ============================================
       */}

      <div className="space-y-4 p-4 md:hidden">
        {items.map((lot) => (
          <article key={lot.id} className="rounded-2xl border border-border bg-surface p-4">
            <h3 className="break-words text-sm font-bold text-ink">{lot.product_name}</h3>

            <p className="mt-2 text-xs text-muted">
              SKU:{" "}
              <span dir="ltr" className="inline-block font-medium text-ink">
                {lot.sku}
              </span>
            </p>

            <p className="mt-2 text-xs text-muted">
              کد سری:{" "}
              <span dir="ltr" className="inline-block font-medium text-ink">
                {lot.batch_code}
              </span>
            </p>

            {/*
             * ======================================
             * 18.1. STATUSES
             * ======================================
             */}

            <div className="mt-4 flex flex-wrap gap-2">
              <ExpiryBadge
                lot={lot}
                today={today}
                warningUntil={warningUntil}
                settingsFailed={expirySettingsFailed}
              />

              <SellableBadge sellable={lot.sellable} />
            </div>

            {/*
             * ======================================
             * 18.2. EXPIRY DATE
             * ======================================
             */}

            <p className="mt-3 text-sm text-ink">
              تاریخ انقضا:{" "}
              <time dateTime={lot.expires_on} title={formatExpiry(lot.expires_on)}>
                {formatExpiry(lot.expires_on)}
              </time>
            </p>

            {/*
             * ======================================
             * 18.3. STOCK QUANTITIES
             * ======================================
             */}

            <dl className="mt-4 grid grid-cols-2 gap-3">
              <QuantityItem label="موجودی فیزیکی" value={lot.on_hand} />

              <QuantityItem label="رزرو موقت" value={lot.held} />

              <QuantityItem label="متعهد سفارش" value={lot.committed} />

              <QuantityItem label="موجودی آزاد سری" value={lot.available} important />
            </dl>

            {/*
             * ======================================
             * 18.4. ACTIONS
             * ======================================
             */}

            <div className="mt-4 border-t border-border pt-4">
              <LotActions lot={lot} disabled={disabled} onAction={openOperation} />
            </div>

            {/*
             * ======================================
             * 18.5. CREATED DATE
             * ======================================
             */}

            <p className="mt-4 text-xs text-muted">
              ثبت سری: <time dateTime={lot.created_at}>{formatCreatedAt(lot.created_at)}</time>
            </p>
          </article>
        ))}
      </div>
    </>
  );
}
