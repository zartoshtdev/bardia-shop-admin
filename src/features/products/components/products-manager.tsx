"use client";

import Link from "next/link";

import {
  Package,
  RefreshCw,
} from "lucide-react";

import {
  useProductsCatalog,
} from "../hooks/use-products-catalog";

import {
  formatCount,
} from "./product-list-primitives";

import {
  ProductsBasicFilters,
} from "./products-basic-filters";

import {
  ProductsAdvancedFilters,
} from "./products-advanced-filters";

import {
  ProductsListViews,
} from "./products-list-views";

import {
  ProductsPagination,
} from "./products-pagination";

export function ProductsManager() {
  const {
    filters,

    draftQuery,
    setDraftQuery,

    result,
    loading,
    error,

    brands,
    categories,

    lookupNotice,
    hasActiveFilters,

    changeFilters,
    clearFilters,
    reloadProducts,
  } = useProductsCatalog();

  return (
    <div className="space-y-6">
      {/* Page header */}

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div>
          <h1 className="text-xl font-bold text-ink">
            مدیریت محصولات
          </h1>

          <p className="mt-2 text-sm leading-7 text-muted">
            مشاهده، جست‌وجو و بررسی محصولات فروشگاه
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/products/new"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-brand"
          >
            افزودن محصول
          </Link>

          <button
            type="button"
            disabled={loading}
            onClick={reloadProducts}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm text-ink hover:bg-canvas disabled:opacity-50"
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

            به‌روزرسانی
          </button>
        </div>
      </header>

      {/* Basic filters */}

      <ProductsBasicFilters
        filters={filters}
        draftQuery={draftQuery}
        onDraftQueryChange={setDraftQuery}
        categories={categories}
        brands={brands}
        onChange={changeFilters}
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* Advanced filters */}

      <ProductsAdvancedFilters
        filters={filters}
        onChange={changeFilters}
      />

      {/* Auxiliary data notice */}

      {lookupNotice && (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          نام بعضی دسته‌ها یا برندها دریافت نشد؛
          نمایش فهرست محصولات ادامه دارد.
        </p>
      )}

      {/* Products list */}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-ink">
            فهرست محصولات
          </h2>

          {result && (
            <p className="text-xs text-muted">
              مجموع:{" "}
              {formatCount(
                result.total,
              )}
            </p>
          )}
        </div>

        <div aria-busy={loading}>
          {/* Loading */}

          {loading ? (
            <p
              role="status"
              className="flex min-h-64 items-center justify-center p-8 text-center text-sm text-muted"
            >
              در حال دریافت محصولات...
            </p>
          ) : error ? (
            /* Error */

            <div
              role="alert"
              className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center"
            >
              <p className="text-sm leading-7 text-red-700">
                {error}
              </p>

              <button
                type="button"
                onClick={reloadProducts}
                className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white"
              >
                تلاش مجدد
              </button>
            </div>
          ) : result &&
            result.total === 0 ? (
            /* Empty results */

            <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center">
              <Package
                size={36}
                aria-hidden="true"
                className="text-muted"
              />

              <p className="text-sm font-semibold text-ink">
                {hasActiveFilters
                  ? "محصولی با این فیلترها پیدا نشد."
                  : "هنوز محصولی ثبت نشده است."}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-11 rounded-xl border border-border px-5 text-sm text-ink"
                >
                  پاک‌کردن فیلترها
                </button>
              ) : (
                <Link
                  href="/products/new"
                  className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-white"
                >
                  ثبت اولین محصول
                </Link>
              )}
            </div>
          ) : result &&
            result.items.length === 0 ? (
            /* Page beyond available results */

            <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center">
              <p className="text-sm text-muted">
                در این صفحه محصولی وجود ندارد.
              </p>

              <button
                type="button"
                onClick={() =>
                  changeFilters(
                    { page: 1 },
                    true,
                  )
                }
                className="min-h-11 rounded-xl border border-border px-5 text-sm text-ink"
              >
                بازگشت به صفحه اول
              </button>
            </div>
          ) : result ? (
            <>
              {/* Responsive views */}

              <ProductsListViews
                items={result.items}
                categories={categories}
                brands={brands}
              />

              {/* Server pagination */}

              <ProductsPagination
                page={result.page}
                pages={result.pages}
                total={result.total}
                onPageChange={(page) =>
                  changeFilters(
                    { page },
                    true,
                  )
                }
              />
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}