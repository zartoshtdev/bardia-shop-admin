import {
  Suspense,
} from "react";

import Link from "next/link";

import type {
  Metadata,
} from "next";

import {
  InventoryManager,
} from "@/features/inventory/components/inventory-manager";

import {
  InventoryExpiryOverview,
} from "@/features/inventory/components/inventory-expiry-overview";

/*
 * ==================================================
 * 01. PAGE METADATA
 * ==================================================
 */

export const metadata: Metadata = {
  title:
    "مدیریت انبار | پنل مدیریت",

  description:
    "مدیریت سری‌های موجودی و هشدارهای تاریخ انقضا",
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
 * 03. PAGE FALLBACK
 * ==================================================
 */

function InventoryPageFallback() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h1 className="text-xl font-bold text-ink">
        مدیریت انبار
      </h1>

      <p
        role="status"
        className="mt-3 text-sm text-muted"
      >
        در حال آماده‌سازی صفحه انبار...
      </p>
    </section>
  );
}

/*
 * ==================================================
 * 04. INVENTORY PAGE
 * ==================================================
 */

export default function InventoryPage() {
  return (
    <div className="space-y-6">
      {/*
       * ============================================
       * 05. INVENTORY NAVIGATION
       * ============================================
       */}

      <nav
        aria-label="صفحات مدیریت انبار"
        className="flex flex-wrap justify-end gap-3"
      >
        <Link
          href="/inventory/history"
          className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-canvas"
        >
          گردش و تاریخچه انبار
        </Link>

        <Link
          href="/inventory/settings"
          className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-canvas"
        >
          تنظیمات انبار
        </Link>
      </nav>

      {/*
       * ============================================
       * 06. REAL EXPIRY WARNINGS
       * ============================================
       */}

      <InventoryExpiryOverview />

      {/*
       * ============================================
       * 07. MAIN INVENTORY MANAGER
       * ============================================
       *
       * Keep all existing features:
       *
       * - List lots
       * - Create lot
       * - Adjust stock
       * - Edit lot
       * - Filters
       * - Pagination
       * - Manual refresh
       */}

      <Suspense
        fallback={
          <InventoryPageFallback />
        }
      >
        <InventoryManager />
      </Suspense>
    </div>
  );
}