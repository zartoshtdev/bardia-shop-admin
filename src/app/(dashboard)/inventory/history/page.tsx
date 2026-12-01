import {
  Suspense,
} from "react";

import type {
  Metadata,
} from "next";

import {
  InventoryHistoryManager,
} from "@/features/inventory/components/inventory-history-manager";

/*
 * ==================================================
 * 01. PAGE METADATA
 * ==================================================
 */

export const metadata: Metadata = {
  title:
    "گردش و تاریخچه انبار | پنل مدیریت",

  description:
    "مشاهده گردش موجودی و تاریخچه مدیریتی سری‌ها",
};

/*
 * ==================================================
 * 02. DYNAMIC PAGE
 * ==================================================
 */

export const dynamic =
  "force-dynamic";

/*
 * ==================================================
 * 03. LOADING FALLBACK
 * ==================================================
 */

function HistoryFallback() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h1 className="text-xl font-bold text-ink">
        گردش و تاریخچه انبار
      </h1>

      <p
        role="status"
        className="mt-3 text-sm text-muted"
      >
        در حال آماده‌سازی تاریخچه...
      </p>
    </section>
  );
}

/*
 * ==================================================
 * 04. PAGE
 * ==================================================
 */

export default function InventoryHistoryPage() {
  return (
    <Suspense
      fallback={<HistoryFallback />}
    >
      <InventoryHistoryManager />
    </Suspense>
  );
}