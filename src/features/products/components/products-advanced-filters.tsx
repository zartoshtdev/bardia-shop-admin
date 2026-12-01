"use client";
import { PersianAdminDatePicker } from "@/features/inventory/components/inventory-parts/persian-admin-date-picker";

import { useEffect, useState, type FormEvent } from "react";

import type { ProductListFilters } from "../shared/lib/product-query";

type Advanced = Pick<
  ProductListFilters,
  "min_price" | "max_price" | "discount" | "expiry" | "created_from" | "created_to"
>;

type Props = {
  filters: ProductListFilters;

  onChange: (changes: Partial<ProductListFilters>) => void;
};

const fieldClass =
  "h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand";

const moneyPattern = /^(0|[1-9][0-9]{0,11})$/;

function normalizeMoney(value: string): string {
  return value
    .trim()
    .replace(/[۰-۹٠-٩]/g, (digit) => {
      const code = digit.charCodeAt(0);

      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    })
    .replace(/[\s,،٬]/g, "");
}

function fromFilters(filters: ProductListFilters): Advanced {
  return {
    min_price: filters.min_price,

    max_price: filters.max_price,

    discount: filters.discount,

    expiry: filters.expiry,

    created_from: filters.created_from,

    created_to: filters.created_to,
  };
}

export function ProductsAdvancedFilters({ filters, onChange }: Props) {
  const [draft, setDraft] = useState<Advanced>(() => fromFilters(filters));

  const [error, setError] = useState<string | null>(null);

  /*
   * Synchronize with browser navigation.
   */

  useEffect(() => {
    setDraft(fromFilters(filters));

    setError(null);
  }, [
    filters.min_price,
    filters.max_price,
    filters.discount,
    filters.expiry,
    filters.created_from,
    filters.created_to,
  ]);

  function patch(changes: Partial<Advanced>) {
    setDraft((current) => ({
      ...current,
      ...changes,
    }));

    setError(null);
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const min_price = normalizeMoney(draft.min_price);

    const max_price = normalizeMoney(draft.max_price);

    if (
      (min_price && !moneyPattern.test(min_price)) ||
      (max_price && !moneyPattern.test(max_price))
    ) {
      setError("قیمت باید عدد صحیح نامنفی و حداکثر ۱۲ رقمی به تومان باشد.");

      return;
    }

    if (min_price && max_price && BigInt(min_price) > BigInt(max_price)) {
      setError("حداقل قیمت نباید از حداکثر قیمت بیشتر باشد.");

      return;
    }

    if (draft.created_from && draft.created_to && draft.created_from > draft.created_to) {
      setError("تاریخ شروع نباید بعد از تاریخ پایان باشد.");

      return;
    }

    onChange({
      ...draft,
      min_price,
      max_price,
    });

    setError(null);
  }

  const active = Boolean(
    filters.min_price ||
    filters.max_price ||
    filters.discount ||
    filters.expiry ||
    filters.created_from ||
    filters.created_to,
  );

  return (
    <details
      open={active}
      className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      <summary className="cursor-pointer text-base font-bold text-ink">
        فیلترهای پیشرفته {active ? "(فعال)" : ""}
      </summary>

      <form onSubmit={apply} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {/* Minimum price */}

          <div className="space-y-2">
            <label htmlFor="products-min-price" className="block text-sm font-semibold text-ink">
              حداقل قیمت مؤثر (تومان)
            </label>

            <input
              id="products-min-price"
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={24}
              value={draft.min_price}
              onChange={(event) =>
                patch({
                  min_price: event.target.value,
                })
              }
              placeholder="مثلاً ۲۵۰۰۰۰"
              className={fieldClass}
            />
          </div>

          {/* Maximum price */}

          <div className="space-y-2">
            <label htmlFor="products-max-price" className="block text-sm font-semibold text-ink">
              حداکثر قیمت مؤثر (تومان)
            </label>

            <input
              id="products-max-price"
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={24}
              value={draft.max_price}
              onChange={(event) =>
                patch({
                  max_price: event.target.value,
                })
              }
              placeholder="مثلاً ۵۰۰۰۰۰"
              className={fieldClass}
            />
          </div>

          {/* Discount */}

          <div className="space-y-2">
            <label htmlFor="products-discount" className="block text-sm font-semibold text-ink">
              تخفیف فعال در حال حاضر
            </label>

            <select
              id="products-discount"
              className={fieldClass}
              value={draft.discount}
              onChange={(event) =>
                patch({
                  discount: event.target.value as Advanced["discount"],
                })
              }
            >
              <option value="">همه</option>

              <option value="true">دارای تخفیف فعال</option>

              <option value="false">بدون تخفیف فعال</option>
            </select>
          </div>

          {/* Expiry */}

          <div className="space-y-2">
            <label htmlFor="products-expiry" className="block text-sm font-semibold text-ink">
              وضعیت تاریخ انقضای سری
            </label>

            <select
              id="products-expiry"
              className={fieldClass}
              value={draft.expiry}
              onChange={(event) =>
                patch({
                  expiry: event.target.value as Advanced["expiry"],
                })
              }
            >
              <option value="">همه</option>

              <option value="near">نزدیک انقضا</option>

              <option value="expired">منقضی‌شده</option>
            </select>
          </div>

          {/* Creation dates */}

          <div className="space-y-2">
            <label htmlFor="products-created-from" className="block text-sm font-semibold text-ink">
              ایجاد شده از تاریخ (شمسی)
            </label>

            <PersianAdminDatePicker
              id="products-created-from"
              label="شروع بازه ایجاد محصول"
              value={draft.created_from}
              onChange={(day) => patch({ created_from: day })}
            />

            {draft.created_from && (
              <button
                type="button"
                onClick={() => patch({ created_from: "" })}
                className="text-xs text-red-700"
              >
                پاک‌کردن تاریخ شروع
              </button>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="products-created-to" className="block text-sm font-semibold text-ink">
              ایجاد شده تا تاریخ (شمسی)
            </label>

            <PersianAdminDatePicker
              id="products-created-to"
              label="پایان بازه ایجاد محصول"
              value={draft.created_to}
              onChange={(day) => patch({ created_to: day })}
            />

            {draft.created_to && (
              <button
                type="button"
                onClick={() => patch({ created_to: "" })}
                className="text-xs text-red-700"
              >
                پاک‌کردن تاریخ پایان
              </button>
            )}
          </div>
        </div>

        <p className="text-xs leading-6 text-muted">
          قیمت، قیمت مؤثر فعلی تنوع مطابق است. تاریخ‌ها شمسی انتخاب می‌شوند و بازه ایجاد طبق روز
          تهران بررسی می‌شود.
        </p>

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="min-h-11 rounded-xl bg-brand px-5 text-sm font-bold text-white"
          >
            اعمال فیلترهای پیشرفته
          </button>

          <button
            type="button"
            className="min-h-11 rounded-xl border border-border px-4 text-sm text-ink"
            onClick={() => {
              const empty = {
                min_price: "",
                max_price: "",
                discount: "",
                expiry: "",
                created_from: "",
                created_to: "",
              } as Advanced;

              setDraft(empty);
              setError(null);
              onChange(empty);
            }}
          >
            پاک‌کردن فیلترهای پیشرفته
          </button>
        </div>
      </form>
    </details>
  );
}
