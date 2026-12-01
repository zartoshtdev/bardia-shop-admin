"use client";

import type {
  ParsedQuery,
} from "../../types/inventory-history-types";

type Props = {
  parsedQuery: ParsedQuery;
};

export function InventoryHistoryBanner({
  parsedQuery,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 24. INFORMATION BANNER
       * ============================================
       */}

      <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-7 text-blue-900">
        {parsedQuery.tab === "movements"
          ? "گردش موجودی فقط تغییرات فیزیکی تعداد کالا را نشان می‌دهد. رزرو موقت و تبدیل رزرو به تعهد سفارش، گردش فیزیکی ایجاد نمی‌کنند."
          : "تاریخچه مدیریتی تغییرات سری‌ها را ثبت می‌کند. رویداد ارسال سفارش در Audit سفارش ثبت می‌شود و لزوماً در Audit سری دیده نمی‌شود."}
      </section>
    </>
  );
}
