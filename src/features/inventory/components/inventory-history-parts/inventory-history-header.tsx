"use client";

import type {
  Dispatch,
  SetStateAction,
} from "react";

import Link from "next/link";

type Props = {
  loading: boolean;

  setReloadVersion: Dispatch<
    SetStateAction<number>
  >;
};

export function InventoryHistoryHeader({
  loading,
  setReloadVersion,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 21. PAGE HEADER
       * ============================================
       */}

      <header className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink">
              گردش و تاریخچه انبار
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
              بررسی تغییرات واقعی تعداد کالا
              و عملیات مدیریتی ثبت‌شده برای
              سری‌های موجودی فروشگاه.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/inventory"
              className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium text-ink hover:bg-canvas"
            >
              بازگشت به انبار
            </Link>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                setReloadVersion(
                  (value) => value + 1,
                )
              }
              className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-medium text-white disabled:opacity-50"
            >
              {loading
                ? "در حال دریافت..."
                : "تازه‌سازی تاریخچه"}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
