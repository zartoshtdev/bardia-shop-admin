"use client";

import type {
  Dispatch,
  FormEvent,
  SetStateAction,
} from "react";

import type {
  FilterDraft,
} from "./audit-filter-model";

import {
  entityOptions,
} from "./audit-labels";

type Props = {
  draft: FilterDraft;

  setDraft: Dispatch<
    SetStateAction<FilterDraft>
  >;

  unknownEntity: boolean;

  filterError: string | null;

  applyFilters: (
    event: FormEvent<HTMLFormElement>,
  ) => void;

  clearFilters: () => void;
};

export function AuditFiltersSection({
  draft,
  setDraft,
  unknownEntity,
  filterError,
  applyFilters,
  clearFilters,
}: Props) {
  return (
    <>
      {/* ===========================================
          FILTERS
      =========================================== */}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <h2 className="text-base font-bold text-ink">
          فیلتر فعالیت‌ها
        </h2>

        <form
          onSubmit={applyFilters}
          className="mt-5 space-y-5"
        >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
  {/* بخش فروشگاه */}

  <label className="block space-y-2">
    <span className="block text-sm font-semibold text-ink">
      بخش فروشگاه
    </span>

    <select
      value={draft.entity}
      onChange={(event) => {
        setDraft((previous) => ({
          ...previous,
          entity: event.target.value,
          entityId: "",
        }));
      }}
      className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
    >
      <option value="">
        همه بخش‌ها
      </option>

      {unknownEntity && (
        <option value={draft.entity}>
          بخش دیگر
        </option>
      )}

      {entityOptions.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  </label>

  {/* ترتیب نمایش */}

  <label className="block space-y-2">
    <span className="block text-sm font-semibold text-ink">
      ترتیب نمایش
    </span>

    <select
      value={draft.sort}
      onChange={(event) =>
        setDraft((previous) => ({
          ...previous,
          sort: event.target.value,
        }))
      }
      className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
    >
      <option value="newest">
        جدیدترین
      </option>

      <option value="oldest">
        قدیمی‌ترین
      </option>
    </select>
  </label>

  {/* تعداد در صفحه */}

  <label className="block space-y-2">
    <span className="block text-sm font-semibold text-ink">
      تعداد در صفحه
    </span>

    <select
      value={draft.limit}
      onChange={(event) =>
        setDraft((previous) => ({
          ...previous,
          limit: event.target.value,
        }))
      }
      className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
    >
      <option value="10">
        ۱۰ رویداد
      </option>

      <option value="20">
        ۲۰ رویداد
      </option>

      <option value="50">
        ۵۰ رویداد
      </option>

      <option value="100">
        ۱۰۰ رویداد
      </option>
    </select>
  </label>
</div>

          {filterError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {filterError}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white"
            >
              اعمال فیلتر
            </button>

            <button
              type="button"
              onClick={clearFilters}
              className="min-h-11 rounded-xl border border-border px-5 text-sm font-medium text-ink"
            >
              پاک‌کردن فیلترها
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
