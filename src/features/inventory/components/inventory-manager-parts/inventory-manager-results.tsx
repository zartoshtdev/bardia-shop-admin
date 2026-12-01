"use client";

import Link from "next/link";

import {
  Warehouse,
} from "lucide-react";

import type {
  InventoryLotsFilters,
  InventoryLotsResponse,
} from "../../schemas/inventory-schema";

import {
  numberFormatter,
} from "../../lib/inventory-manager-formatters";

import {
  InventoryTable,
} from "../inventory-table";

type Props = {
  data: InventoryLotsResponse | null;

  filters: InventoryLotsFilters;

  loading: boolean;

  loadError: string | null;

  reloadInventory: () => Promise<void>;

  updateFilters: (
    changes: Partial<InventoryLotsFilters>,
  ) => void;
};

export function InventoryManagerResults({
  data,
  filters,
  loading,
  loadError,
  reloadInventory,
  updateFilters,
}: Props) {
  return (
    <>
          {/*
           * ========================================
           * 20.5. INVENTORY DATA CONTAINER
           * ========================================
           */}

          <section

            aria-busy={loading}

            className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"

          >

            {/*
             * ======================================
             * 20.6. TABLE HEADER
             * ======================================
             */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">

              <div>

                <h2 className="text-lg font-bold text-ink">
                  فهرست سری‌های موجودی
                </h2>

                <p className="mt-2 text-xs leading-6 text-muted">

                  {data

                    ? `تعداد سری‌های مطابق فیلتر: ${numberFormatter.format(
                        data.total,
                      )}`

                    : "در انتظار دریافت اطلاعات"}

                </p>

              </div>

              <Link

                href="/products"

                className="inline-flex min-h-10 items-center rounded-xl border border-border px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas"

              >
                مشاهده محصولات
              </Link>

            </div>

            {/*
             * ======================================
             * 20.7. INITIAL LOADING
             * ======================================
             */}

            {loading && !data && (

              <div

                role="status"

                className="space-y-4 p-6"

              >

                <p className="text-sm text-muted">
                  در حال دریافت موجودی واقعی
                  از سرور...
                </p>

                <div className="h-12 animate-pulse rounded-xl bg-canvas motion-reduce:animate-none" />

                <div className="h-12 animate-pulse rounded-xl bg-canvas motion-reduce:animate-none" />

                <div className="h-12 animate-pulse rounded-xl bg-canvas motion-reduce:animate-none" />

              </div>

            )}

            {/*
             * ======================================
             * 20.8. EMPTY STATE
             * ======================================
             */}

            {data &&
              data.items.length === 0 && (

                <div className="px-6 py-12 text-center">

                  <Warehouse

                    size={36}

                    aria-hidden="true"

                    className="mx-auto text-muted"

                  />

                  <h3 className="mt-4 text-base font-semibold text-ink">
                    سری موجودی پیدا نشد
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-muted">

                    {data.total === 0

                      ? "در حال حاضر هیچ سری موجودی با فیلترهای انتخاب‌شده وجود ندارد."

                      : "در این صفحه سری موجودی وجود ندارد. صفحه دیگری را انتخاب کنید."}

                  </p>

                  {data.total > 0 && (

                    <button

                      type="button"

                      onClick={() =>
                        updateFilters({
                          page: 1,
                        })
                      }

                      className="mt-4 min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-ink hover:bg-canvas"

                    >
                      رفتن به صفحه اول
                    </button>

                  )}

                </div>

              )}

            {/*
             * ======================================
             * 20.9. INVENTORY TABLE
             * ======================================
             */}

            {data &&
              data.items.length > 0 && (

                <InventoryTable

                  items={data.items}

                  expiryFilter={
                    filters.expiry
                  }

                  disabled={
                    loading ||
                    Boolean(loadError)
                  }

                  onRefresh={() => {
                    void reloadInventory();
                  }}

                />

              )}

            {/*
             * ======================================
             * 20.10. PAGINATION
             * ======================================
             */}

            {data && (

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border p-5">

                <p className="text-sm text-muted">

                  {data.pages === 0

                    ? "نتیجه‌ای برای نمایش وجود ندارد."

                    : `صفحه ${numberFormatter.format(
                        data.page,
                      )} از ${numberFormatter.format(
                        data.pages,
                      )}`}

                </p>

                <div className="flex flex-wrap gap-2">

                  <button

                    type="button"

                    onClick={() =>
                      updateFilters({
                        page:
                          (filters.page ?? 1) - 1,
                      })
                    }

                    disabled={
                      loading ||
                      data.page <= 1
                    }

                    className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"

                  >
                    صفحه قبل
                  </button>

                  <button

                    type="button"

                    onClick={() =>
                      updateFilters({
                        page:
                          (filters.page ?? 1) + 1,
                      })
                    }

                    disabled={
                      loading ||
                      data.pages === 0 ||
                      data.page >= data.pages
                    }

                    className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"

                  >
                    صفحه بعد
                  </button>

                </div>

              </div>

            )}

          </section>
    </>
  );
}
