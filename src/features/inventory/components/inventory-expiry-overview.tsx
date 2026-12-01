"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { ApiError } from "@/shared/lib/api/api-error";

import { getInventoryLots } from "../api/inventory-api";

import { getInventorySettings } from "../api/inventory-settings-api";

/*
 * ==================================================
 * 01. TYPES
 * ==================================================
 */

type Props = {
  refreshToken?: number;
};

type ExpiryOverviewData = {
  warningDays: number;
  nearCount: number;
  expiredCount: number;
};

/*
 * ==================================================
 * 02. FORMATTERS
 * ==================================================
 */

const numberFormatter = new Intl.NumberFormat("fa-IR");

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/*
 * ==================================================
 * 03. ERROR HANDLING
 * ==================================================
 */

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "دریافت هشدارهای انبار انجام نشد.";
}

/*
 * ==================================================
 * 04. INVENTORY EXPIRY OVERVIEW
 * ==================================================
 *
 * Counts are received from backend totals.
 *
 * The inventory settings link has been removed.
 *
 * Links to near and expired inventory remain.
 *
 * The refresh button remains available.
 */

export function InventoryExpiryOverview({ refreshToken = 0 }: Props) {
  /*
   * ================================================
   * 05. STATE
   * ================================================
   */

  const [revision, setRevision] = useState(0);

  const [data, setData] = useState<ExpiryOverviewData | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  /*
   * ================================================
   * 06. FETCH EXPIRY INFORMATION
   * ================================================
   */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setLoading(true);

    setError(null);

    setData(null);

    /*
     * ==============================================
     * 06.1. FETCH REAL BACKEND DATA
     * ==============================================
     */

    void Promise.all([
      getInventorySettings(controller.signal),

      getInventoryLots(
        {
          expiry: "near",
          page: 1,
          limit: 10,
          sort: "newest",
        },
        controller.signal,
      ),

      getInventoryLots(
        {
          expiry: "expired",
          page: 1,
          limit: 10,
          sort: "newest",
        },
        controller.signal,
      ),
    ]).then(
      ([settings, near, expired]) => {
        if (!active || controller.signal.aborted) {
          return;
        }

        setData({
          warningDays: settings.expiry_warning_days,

          nearCount: near.total,

          expiredCount: expired.total,
        });

        setLoading(false);
      },

      (cause: unknown) => {
        if (!active || controller.signal.aborted) {
          return;
        }

        setError(getErrorMessage(cause));

        setLoading(false);
      },
    );

    /*
     * ==============================================
     * 06.2. CLEANUP
     * ==============================================
     */

    return () => {
      active = false;

      controller.abort();
    };
  }, [revision, refreshToken]);

  /*
   * ================================================
   * 07. RENDER
   * ================================================
   */

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      {/*
       * ============================================
       * 08. HEADER
       * ============================================
       */}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink">هشدارهای تاریخ انقضا</h2>

          <p className="mt-2 text-sm leading-7 text-muted">
            تعداد سری‌های نیازمند بررسی، بر اساس تاریخ تهران و تنظیمات واقعی فروشگاه.
          </p>
        </div>

        {/*
         * ==========================================
         * 09. REFRESH BUTTON
         * ==========================================
         */}

        <button
          type="button"

          disabled={loading}

          onClick={() => {
            setRevision((value) => value + 1);
          }}

          className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-ink disabled:opacity-50"
        >
          {loading ? "در حال دریافت..." : "تازه‌سازی هشدارها"}
        </button>
      </header>

      {/*
       * ============================================
       * 10. LOADING STATE
       * ============================================
       */}

      {loading && (
        <p role="status" className="mt-5 text-sm text-muted">
          در حال دریافت هشدارها از سرور...
        </p>
      )}

      {/*
       * ============================================
       * 11. ERROR STATE
       * ============================================
       */}

      {error && (
        <p
          role="alert"

          className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {/*
       * ============================================
       * 12. EXPIRY CARDS
       * ============================================
       */}

      {data && (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {/*
             * ======================================
             * 12.1. NEAR EXPIRY
             * ======================================
             */}

            <Link
              href="/inventory?expiry=near#inventory-expiry-focus"

              className="rounded-2xl border border-amber-200 bg-amber-50 p-5 transition-colors hover:bg-amber-100"
            >
              <p className="text-sm font-semibold text-amber-900">سری‌های نزدیک انقضا</p>

              <p className="mt-3 text-3xl font-bold text-amber-900">
                {formatNumber(data.nearCount)}
              </p>

              <p className="mt-3 text-xs leading-6 text-amber-800">
                از امروز تا {formatNumber(data.warningDays)} روز آینده، مطابق تنظیمات سرور.
              </p>
            </Link>

            {/*
             * ======================================
             * 12.2. EXPIRED LOTS
             * ======================================
             */}

            <Link
              href="/inventory?expiry=expired#inventory-expiry-focus"

              className="rounded-2xl border border-red-200 bg-red-50 p-5 transition-colors hover:bg-red-100"
            >
              <p className="text-sm font-semibold text-red-900">سری‌های منقضی‌شده</p>

              <p className="mt-3 text-3xl font-bold text-red-900">
                {formatNumber(data.expiredCount)}
              </p>

              <p className="mt-3 text-xs leading-6 text-red-800">
                سری‌های دارای موجودی فیزیکی مثبت که تاریخ انقضای آن‌ها گذشته است.
              </p>
            </Link>
          </div>

          {/*
           * ========================================
           * 13. INFORMATION
           * ========================================
           */}

          <p className="mt-4 text-xs leading-6 text-muted">
            شمارنده‌ها تعداد سری هستند، نه مجموع تعداد کالا.
          </p>
        </>
      )}
    </section>
  );
}
