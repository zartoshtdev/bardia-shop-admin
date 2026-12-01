"use client";
import { PersianExpiryDatePicker } from "../inventory-parts/persian-expiry-date-picker";

import type { Dispatch, SetStateAction, FormEvent } from "react";

import Link from "next/link";

import { RefreshCw } from "lucide-react";

import type { ProductDetail } from "@/features/products/schemas/product-schema";

/*
 * ==================================================
 * 02. INPUT STYLES
 * ==================================================
 */

const inputClass = [
  "min-h-11 w-full rounded-xl",
  "border border-border bg-surface",
  "px-3 text-sm text-ink outline-none",
  "focus-visible:border-brand",
].join(" ");

type Props = {
  selectedVariant: ProductDetail["variants"][number] | undefined;

  batchCode: string;
  setBatchCode: Dispatch<SetStateAction<string>>;

  expiresOn: string;
  setExpiresOn: Dispatch<SetStateAction<string>>;

  quantityText: string;
  setQuantityText: Dispatch<SetStateAction<string>>;

  sellable: boolean;
  setSellable: Dispatch<SetStateAction<boolean>>;

  reason: string;
  setReason: Dispatch<SetStateAction<string>>;

  expired: boolean;

  expiredAccepted: boolean;
  setExpiredAccepted: Dispatch<SetStateAction<boolean>>;

  locked: boolean;
  submitting: boolean;
  uncertain: boolean;
  error: string | null;

  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>;

  cancelCreate: () => void;
};

export function InventoryLotForm({
  selectedVariant,
  batchCode,
  setBatchCode,
  expiresOn,
  setExpiresOn,
  quantityText,
  setQuantityText,
  sellable,
  setSellable,
  reason,
  setReason,
  expired,
  expiredAccepted,
  setExpiredAccepted,
  locked,
  submitting,
  uncertain,
  error,
  submit,
  cancelCreate,
}: Props) {
  return (
    <>
      {/*
       * ========================================
       * 20. CREATE LOT FORM
       * ========================================
       */}

      {selectedVariant && (
        <form
          onSubmit={(event) => void submit(event)}

          className="space-y-4 rounded-xl border border-brand/20 bg-brand/5 p-4 sm:p-5"
        >
          <h3 className="text-sm font-bold text-ink">
            ۳. ثبت محموله برای SKU: <span dir="ltr">{selectedVariant.sku}</span>
          </h3>

          {/*
           * ====================================
           * 20.1. INPUT FIELDS
           * ====================================
           */}

          <fieldset
            disabled={locked}

            className="grid gap-4 sm:grid-cols-2"
          >
            <label className="space-y-2 text-sm text-ink">
              <span className="block font-medium">کد سری ساخت *</span>

              <input
                required

                value={batchCode}

                maxLength={100}

                onChange={(event) => setBatchCode(event.target.value)}

                className={inputClass}
              />
            </label>

            <div className="space-y-2 text-sm text-ink">
              <span className="block font-medium">تاریخ انقضا (شمسی) *</span>

              <PersianExpiryDatePicker
                value={expiresOn}
                onChange={(nextGregorianDate) => {
                  setExpiresOn(nextGregorianDate);
                  setExpiredAccepted(false);
                }}
              />
            </div>

            <label className="space-y-2 text-sm text-ink">
              <span className="block font-medium">تعداد دریافت‌شده *</span>

              <input
                required

                inputMode="numeric"

                value={quantityText}

                onChange={(event) => setQuantityText(event.target.value)}

                placeholder="مثلاً ۲۰"

                className={inputClass}
              />
            </label>

            <label className="flex items-center gap-3 self-end rounded-xl border border-border bg-surface p-3 text-sm text-ink">
              <input
                type="checkbox"

                checked={sellable}

                onChange={(event) => setSellable(event.target.checked)}

                className="size-4 accent-brand"
              />
              مجوز فروش این سری فعال باشد
            </label>
          </fieldset>

          {/*
           * ====================================
           * 20.2. REASON
           * ====================================
           */}

          <label className="block space-y-2 text-sm text-ink">
            <span className="block font-medium">دلیل ورود کالا *</span>

            <textarea
              required

              rows={3}

              maxLength={1000}

              disabled={locked}

              value={reason}

              onChange={(event) => setReason(event.target.value)}

              className={`${inputClass} py-3`}
            />
          </label>

          {/*
           * ====================================
           * 20.3. EXPIRED WARNING
           * ====================================
           */}

          {expired && (
            <label className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm leading-7 text-amber-900">
              <input
                type="checkbox"

                checked={expiredAccepted}

                disabled={locked}

                onChange={(event) => setExpiredAccepted(event.target.checked)}

                className="mt-1 size-4 shrink-0"
              />
              سری منقضی شده است. حتی با مجوز فروش فعال، موجودی قابل فروش ایجاد نمی‌کند. این موضوع را
              تأیید می‌کنم.
            </label>
          )}

          {/*
           * ====================================
           * 20.4. ERROR
           * ====================================
           */}

          {error && (
            <p
              role="alert"

              className="rounded-xl bg-red-50 p-3 text-sm leading-7 text-red-800"
            >
              {error}
            </p>
          )}

          {/*
           * ====================================
           * 20.5. UNCERTAIN RESULT
           * ====================================
           */}

          {uncertain && (
            <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm leading-7 text-amber-900">
              <p>
                ارسال مجدد قفل شده است. ابتدا نتیجه عملیات را در همه صفحات سری‌های همین تنوع بررسی
                کنید.
              </p>

              <Link
                href={`/inventory?variant_id=${encodeURIComponent(selectedVariant.id)}`}

                className="inline-flex min-h-10 items-center rounded-lg border border-amber-300 px-3 font-semibold"
              >
                مشاهده سری‌های همین تنوع
              </Link>
            </div>
          )}

          {/*
           * ====================================
           * 21. SUBMIT AND CANCEL BUTTONS
           * ====================================
           */}

          <div className="flex flex-wrap items-center gap-3">
            {/*
             * ==================================
             * 21.1. SUBMIT
             * ==================================
             */}

            <button
              type="submit"

              disabled={locked || (expired && !expiredAccepted)}

              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting && (
                <RefreshCw
                  size={17}

                  className="animate-spin"

                  aria-hidden="true"
                />
              )}

              {submitting ? "در حال ثبت سری..." : "ثبت سری موجودی"}
            </button>

            {/*
             * ==================================
             * 21.2. CANCEL
             * ==================================
             */}

            <button
              type="button"

              onClick={cancelCreate}

              disabled={locked}

              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
            >
              انصراف
            </button>
          </div>

          <p className="text-xs leading-6 text-muted">
            این عملیات فقط سری تازه می‌سازد و مقدار موجودی قابل فروش را به‌صورت دستی تغییر نمی‌دهد.
          </p>
        </form>
      )}
    </>
  );
}
