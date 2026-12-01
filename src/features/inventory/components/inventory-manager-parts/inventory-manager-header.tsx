"use client";

import {
  RefreshCw,
  Warehouse,
} from "lucide-react";

import type {
  InventoryLotsFilters,
} from "../../schemas/inventory-schema";

type Props = {
  loading: boolean;

  filters: InventoryLotsFilters | null;

  reloadInventory: () => Promise<void>;
};

export function InventoryManagerHeader({
  loading,
  filters,
  reloadInventory,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 18. PAGE HEADER
       * ============================================
       */}

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">

        <div className="flex items-start gap-3">

          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">

            <Warehouse
              size={24}
              aria-hidden="true"
            />

          </div>

          <div className="space-y-2">

            <h1 className="text-2xl font-bold text-ink">
              مدیریت انبار
            </h1>

            <p className="max-w-2xl text-sm leading-7 text-muted">
              مشاهده سری‌های موجودی، رزروهای
              مشتریان و تعداد متعهدشده به
              سفارش‌های ارسال‌نشده فروشگاه.
            </p>

            <p className="text-xs leading-6 text-muted">
              اطلاعات بر اساس آخرین دریافت موفق
              از سرور نمایش داده می‌شوند.
            </p>

          </div>

        </div>

        {/*
         * ==========================================
         * 18.1. REFRESH
         * ==========================================
         */}

        <button

          type="button"

          onClick={() => {
            void reloadInventory();
          }}

          disabled={
            loading ||
            !filters
          }

          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"

        >

          <RefreshCw

            size={18}

            aria-hidden="true"

            className={
              loading
                ? "animate-spin motion-reduce:animate-none"
                : ""
            }

          />

          {loading
            ? "در حال تازه‌سازی..."
            : "تازه‌سازی"}

        </button>

      </header>
    </>
  );
}
