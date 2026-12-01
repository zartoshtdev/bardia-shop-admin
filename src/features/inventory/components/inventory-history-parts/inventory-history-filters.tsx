"use client";

import type {
  Dispatch,
  FormEvent,
  SetStateAction,
} from "react";

import type {
  InventoryHistoryFilters,
} from "../../schemas/inventory-history-schema";

const inputClass =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:border-brand";

type Props = {
  lotDraft: string;

  setLotDraft: Dispatch<
    SetStateAction<string>
  >;

  filterError: string | null;

  setFilterError: Dispatch<
    SetStateAction<string | null>
  >;

  filters: InventoryHistoryFilters;

  applyLotFilter: (
    event: FormEvent<HTMLFormElement>,
  ) => void;

  updateQuery: (
    changes: Record<string, string | null>,
  ) => void;
};

export function InventoryHistoryFilters({
  lotDraft,
  setLotDraft,
  filterError,
  setFilterError,
  filters,
  applyLotFilter,
  updateQuery,
}: Props) {
  return (
    <>
      {/*
       * ============================================
       * 23. FILTERS
       * ============================================
       */}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <h2 className="text-base font-bold text-ink">
          فیلترهای تاریخچه
        </h2>

        {/*
         * ==========================================
         * 23.1. LOT ID FILTER
         * ==========================================
         */}

        <form
          onSubmit={applyLotFilter}
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <label className="flex-1 space-y-2">
            <span className="block text-sm font-medium text-ink">
              شناسه سری موجودی
            </span>

            <input
              dir="ltr"
              value={lotDraft}
              onChange={(event) =>
                setLotDraft(
                  event.target.value,
                )
              }
            placeholder="UUID"
              className={inputClass}
            />
          </label>

          <button
            type="submit"
            className="min-h-11 rounded-xl border border-border px-5 text-sm font-medium text-ink hover:bg-canvas"
          >
            اعمال فیلتر سری
          </button>

          {filters.lot_id && (
            <button
              type="button"
              onClick={() => {
                setLotDraft("");

                setFilterError(null);

                updateQuery({
                  lot_id: null,
                });
              }}
              className="min-h-11 rounded-xl border border-border px-4 text-sm text-ink hover:bg-canvas"
            >
              نمایش کل انبار
            </button>
          )}
        </form>

        {filterError && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-700"
          >
            {filterError}
          </p>
        )}

        {/*
         * ==========================================
         * 23.2. SORT AND PAGE SIZE
         * ==========================================
         */}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="space-y-2">
            <span className="block text-sm font-medium text-ink">
              مرتب‌سازی
            </span>

            <select
              value={filters.sort}
              onChange={(event) =>
                updateQuery({
                  sort:
                    event.target.value,
                })
              }
              className={inputClass}
            >
              <option value="newest">
                جدیدترین رویدادها
              </option>

              <option value="oldest">
                قدیمی‌ترین رویدادها
              </option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="block text-sm font-medium text-ink">
              تعداد هر صفحه
            </span>

            <select
              value={filters.limit}
              onChange={(event) =>
                updateQuery({
                  limit:
                    event.target.value,
                })
              }
              className={inputClass}
            >
              <option value={10}>
                ۱۰ رویداد
              </option>

              <option value={20}>
                ۲۰ رویداد
              </option>

              <option value={50}>
                ۵۰ رویداد
              </option>

              <option value={100}>
                ۱۰۰ رویداد
              </option>
            </select>
          </label>
        </div>
      </section>
    </>
  );
}
