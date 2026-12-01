"use client";

import type {
  InventoryLotListItem,
} from "../../schemas/inventory-schema";

import {
  formatNumber,
} from "../../lib/inventory-lot-display";

type Props = {
  lot: InventoryLotListItem;
};

export function InventoryLotSnapshot({
  lot,
}: Props) {
  return (
    <>
        {/*
         * ==========================================
         * 24. CURRENT INVENTORY SNAPSHOT
         * ==========================================
         */}

        <section className="rounded-xl border border-border bg-canvas p-4">
          <h3 className="text-sm font-bold text-ink">
            آخرین وضعیت نمایش‌داده‌شده
          </h3>

          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted">
                فیزیکی
              </dt>

              <dd className="mt-1 text-lg font-bold text-ink">
                {formatNumber(
                  lot.on_hand,
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted">
                رزرو موقت
              </dt>

              <dd className="mt-1 text-lg font-bold text-ink">
                {formatNumber(
                  lot.held,
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted">
                متعهد سفارش
              </dt>

              <dd className="mt-1 text-lg font-bold text-ink">
                {formatNumber(
                  lot.committed,
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted">
                قابل فروش
              </dt>

              <dd className="mt-1 text-lg font-bold text-brand">
                {formatNumber(
                  lot.available,
                )}
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-xs leading-6 text-muted">
            این مقادیر مربوط به آخرین دریافت جدول
            هستند. هنگام ثبت، بک‌اند موجودی و
            تخصیص‌های واقعی همان لحظه را بررسی
            می‌کند.
          </p>
        </section>
    </>
  );
}
