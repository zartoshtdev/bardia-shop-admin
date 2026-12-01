"use client";

import type { InventoryLotListItem } from "../../schemas/inventory-schema";

import type { InventoryLotAction } from "../inventory-lot-dialog";

import { formatNumber, formatExpiry, formatCreatedAt } from "../../lib/inventory-table-formatters";

import { ExpiryBadge } from "./inventory-expiry-badge";

import { SellableBadge } from "./inventory-sellable-badge";

import { LotActions } from "./inventory-lot-actions";

type Props = {
  items: InventoryLotListItem[];

  disabled: boolean;

  today: string;

  warningUntil: string | null;

  expirySettingsFailed: boolean;

  openOperation: (lot: InventoryLotListItem, mode: InventoryLotAction) => void;
};

export function InventoryTableDesktop({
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
       * 19. DESKTOP TABLE
       * ============================================
       */}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1250px] text-right">
          <thead className="bg-canvas text-xs text-muted">
            <tr>
              <th scope="col" className="px-4 py-4 font-semibold">
                محصول / تنوع
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                کد سری
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                تاریخ انقضا
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                فیزیکی
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                رزرو موقت
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                متعهد سفارش
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                موجودی آزاد سری
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                وضعیت فروش سری
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                عملیات
              </th>

              <th scope="col" className="px-4 py-4 font-semibold">
                ثبت سری
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {items.map((lot) => (
              <tr key={lot.id} className="hover:bg-canvas/60">
                {/*
                 * ==================================
                 * 19.1. PRODUCT / VARIANT
                 * ==================================
                 */}

                <td className="px-4 py-4">
                  <p className="max-w-52 break-words text-sm font-semibold text-ink">
                    {lot.product_name}
                  </p>

                  <p dir="ltr" className="mt-2 text-right text-xs text-muted">
                    {lot.sku}
                  </p>
                </td>

                {/*
                 * ==================================
                 * 19.2. BATCH CODE
                 * ==================================
                 */}

                <td dir="ltr" className="px-4 py-4 text-right text-sm text-ink">
                  {lot.batch_code}
                </td>

                {/*
                 * ==================================
                 * 19.3. EXPIRY
                 * ==================================
                 */}

                <td className="px-4 py-4">
                  <time
                    dateTime={lot.expires_on}
                    title={formatExpiry(lot.expires_on)}
                    className="block whitespace-nowrap text-sm text-ink"
                  >
                    {formatExpiry(lot.expires_on)}
                  </time>

                  <div className="mt-2">
                    <ExpiryBadge
                      lot={lot}
                      today={today}
                      warningUntil={warningUntil}
                      settingsFailed={expirySettingsFailed}
                    />
                  </div>
                </td>

                {/*
                 * ==================================
                 * 19.4. PHYSICAL
                 * ==================================
                 */}

                <td className="px-4 py-4 text-sm font-semibold text-ink">
                  {formatNumber(lot.on_hand)}
                </td>

                {/*
                 * ==================================
                 * 19.5. HELD
                 * ==================================
                 */}

                <td className="px-4 py-4 text-sm text-ink">{formatNumber(lot.held)}</td>

                {/*
                 * ==================================
                 * 19.6. COMMITTED
                 * ==================================
                 */}

                <td className="px-4 py-4 text-sm text-ink">{formatNumber(lot.committed)}</td>

                {/*
                 * ==================================
                 * 19.7. AVAILABLE
                 * ==================================
                 */}

                <td className="px-4 py-4 text-sm font-bold text-brand">
                  {formatNumber(lot.available)}
                </td>

                {/*
                 * ==================================
                 * 19.8. SELLABLE
                 * ==================================
                 */}

                <td className="px-4 py-4">
                  <SellableBadge sellable={lot.sellable} />
                </td>

                {/*
                 * ==================================
                 * 19.9. ACTIONS
                 * ==================================
                 */}

                <td className="px-4 py-4">
                  <LotActions lot={lot} disabled={disabled} onAction={openOperation} />
                </td>

                {/*
                 * ==================================
                 * 19.10. CREATED DATE
                 * ==================================
                 */}

                <td className="whitespace-nowrap px-4 py-4 text-xs text-muted">
                  <time dateTime={lot.created_at}>{formatCreatedAt(lot.created_at)}</time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
