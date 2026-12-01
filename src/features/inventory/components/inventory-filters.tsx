"use client";

import type { ProductDetail } from "@/features/products/schemas/product-schema";

import type { InventoryLotsFilters } from "../schemas/inventory-schema";

import { InventoryProductPicker } from "./inventory-product-picker";

/*
 * ==================================================
 * 01. COMPONENT PROPS
 * ==================================================
 */

type InventoryFiltersProps = {
  filters: InventoryLotsFilters;

  onChange: (changes: Partial<InventoryLotsFilters>) => void;

  productId: string | null;

  selectedProduct: ProductDetail | null;

  onProductSelect: (product: ProductDetail) => void;

  onClearProduct: () => void;
};

/*
 * ==================================================
 * 02. SHARED INPUT STYLES
 * ==================================================
 */

const selectClasses = [
  "min-h-11 w-full rounded-xl",
  "border border-border bg-surface",
  "px-3 text-sm text-ink",
  "outline-none",
  "focus-visible:border-brand",
  "focus-visible:ring-2",
  "focus-visible:ring-brand/20",
].join(" ");

/*
 * ==================================================
 * 03. INVENTORY FILTERS
 * ==================================================
 */

export function InventoryFilters({
  filters,
  onChange,
  productId,
  selectedProduct,
  onProductSelect,
  onClearProduct,
}: InventoryFiltersProps) {
  return (
    <section
      id="inventory-filters"
      className="scroll-mt-2 rounded-2xl border border-border bg-surface p-5 shadow-card sm:scroll-mt-4 sm:p-6"
    >
      {/*
       * ============================================
       * 04. HEADER
       * ============================================
       */}

      <div className="mb-5">
        <h2 className="text-lg font-bold text-ink">فیلترهای موجودی</h2>

        <p className="mt-2 text-sm leading-7 text-muted">
          محصول موردنظر را انتخاب کنید یا سری‌های موجودی را بر اساس تاریخ انقضا، ترتیب ایجاد و تعداد
          ردیف‌های هر صفحه مشاهده کنید.
        </p>
      </div>

      {/*
       * ============================================
       * 05. PRODUCT SEARCH
       * ============================================
       *
       * Reuse the existing product picker.
       *
       * Product details contain all variants,
       * including inactive variants.
       */}

      <div className="mb-5">
        <InventoryProductPicker
          disabled={false}

          onSelectionStart={() => {
            /*
             * Searching does not automatically
             * clear the selected product.
             */
          }}

          onSelect={onProductSelect}
        />
      </div>

      {/*
       * ============================================
       * 06. SELECTED PRODUCT
       * ============================================
       */}

      {productId && (
        <div className="mb-5 rounded-xl border border-brand/20 bg-brand/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">فیلتر محصول فعال است</p>

              <p className="mt-1 text-sm leading-7 text-muted">
                {selectedProduct
                  ? `${selectedProduct.name} — تمام تنوع‌ها، حتی غیرفعال‌ها`
                  : "در حال دریافت اطلاعات کامل محصول..."}
              </p>
            </div>

            <button
              type="button"

              onClick={onClearProduct}

              className="min-h-10 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas"
            >
              نمایش کل انبار
            </button>
          </div>
        </div>
      )}

      {/*
       * ============================================
       * 07. SELECTED VARIANT
       * ============================================
       */}

      {filters.variant_id && (
        <div className="mb-5 rounded-xl border border-brand/20 bg-brand/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">فیلتر تنوع فعال است</p>

              <p className="mt-1 text-xs leading-6 text-muted">
                فقط سری‌های موجودی این تنوع نمایش داده می‌شوند.
              </p>

              <code dir="ltr" className="mt-2 block break-all text-xs text-muted">
                {filters.variant_id}
              </code>
            </div>

            <button
              type="button"

              onClick={() =>
                onChange({
                  variant_id: undefined,
                })
              }

              className="min-h-10 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas"
            >
              نمایش کل انبار
            </button>
          </div>
        </div>
      )}

      {/*
       * ============================================
       * 08. FILTER CONTROLS
       * ============================================
       */}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/*
         * ==========================================
         * 08.1. EXPIRY FILTER
         * ==========================================
         */}

        <div className="space-y-2">
          <label htmlFor="inventory-expiry" className="block text-sm font-medium text-ink">
            وضعیت انقضا
          </label>

          <select
            id="inventory-expiry"

            value={filters.expiry ?? ""}

            onChange={(event) => {
              const value = event.target.value;

              onChange({
                expiry: value === "" ? undefined : (value as "near" | "expired"),
              });
            }}

            className={selectClasses}
          >
            <option value="">همه سری‌ها</option>

            <option value="near">نزدیک انقضا</option>

            <option value="expired">منقضی‌شده</option>
          </select>
        </div>

        {/*
         * ==========================================
         * 08.2. SORT ORDER
         * ==========================================
         */}

        <div className="space-y-2">
          <label htmlFor="inventory-sort" className="block text-sm font-medium text-ink">
            ترتیب نمایش
          </label>

          <select
            id="inventory-sort"

            value={filters.sort ?? "newest"}

            onChange={(event) => {
              onChange({
                sort: event.target.value as "newest" | "oldest",
              });
            }}

            className={selectClasses}
          >
            <option value="newest">جدیدترین سری‌ها</option>

            <option value="oldest">قدیمی‌ترین سری‌ها</option>
          </select>
        </div>

        {/*
         * ==========================================
         * 08.3. PAGE SIZE
         * ==========================================
         */}

        <div className="space-y-2">
          <label htmlFor="inventory-limit" className="block text-sm font-medium text-ink">
            تعداد ردیف در هر صفحه
          </label>

          <select
            id="inventory-limit"

            value={filters.limit ?? 20}

            onChange={(event) => {
              onChange({
                limit: Number(event.target.value) as 10 | 20 | 50 | 100,
              });
            }}

            className={selectClasses}
          >
            <option value={10}>۱۰ ردیف</option>

            <option value={20}>۲۰ ردیف</option>

            <option value={50}>۵۰ ردیف</option>

            <option value={100}>۱۰۰ ردیف</option>
          </select>
        </div>
      </div>
    </section>
  );
}
