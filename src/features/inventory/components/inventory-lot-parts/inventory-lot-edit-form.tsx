"use client";
import { PersianExpiryDatePicker } from "../inventory-parts/persian-expiry-date-picker";

import { RefreshCw } from "lucide-react";

import type { Dispatch, FormEvent, SetStateAction } from "react";

import type { PendingInventoryAdjustment } from "../../shared/lib/pending-inventory-adjustment";

import type { InventoryLotAction } from "../../types/inventory-lot-dialog-types";

import { inputClass, formatNumber } from "../../lib/inventory-lot-display";

type Props = {
  mode: InventoryLotAction;
  finished: boolean;
  formDisabled: boolean;

  pending: PendingInventoryAdjustment | null;

  editOutcomeUncertain: boolean;

  batchCode: string;
  setBatchCode: Dispatch<SetStateAction<string>>;

  expiresOn: string;
  setExpiresOn: Dispatch<SetStateAction<string>>;

  sellable: boolean;
  setSellable: Dispatch<SetStateAction<boolean>>;

  editReason: string;
  setEditReason: Dispatch<SetStateAction<string>>;

  allocated: number;
  hasAllocations: boolean;
  metadataChanged: boolean;

  allocationConfirmed: boolean;

  setAllocationConfirmed: Dispatch<SetStateAction<boolean>>;

  busy: boolean;

  submitEdit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
};

export function InventoryLotEditForm({
  mode,
  finished,
  formDisabled,
  pending,
  editOutcomeUncertain,
  batchCode,
  setBatchCode,
  expiresOn,
  setExpiresOn,
  sellable,
  setSellable,
  editReason,
  setEditReason,
  allocated,
  hasAllocations,
  metadataChanged,
  allocationConfirmed,
  setAllocationConfirmed,
  busy,
  submitEdit,
}: Props) {
  return (
    <>
      {/*
       * ==========================================
       * 31. METADATA EDIT FORM
       * ==========================================
       */}

      {mode === "edit" && !finished && (
        <form onSubmit={(event) => void submitEdit(event)} className="space-y-4">
          <fieldset
            disabled={formDisabled || Boolean(pending) || editOutcomeUncertain}
            className="space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-ink">ویرایش مشخصات سری</h3>

              <p className="mt-2 text-sm leading-7 text-muted">
                این بخش فقط اطلاعات سری و مجوز فروش را تغییر می‌دهد؛ تعداد فیزیکی ثابت می‌ماند.
              </p>
            </div>

            {/*
             * ==================================
             * 31.1. BATCH CODE
             * ==================================
             */}

            <label className="block space-y-2 text-sm text-ink">
              <span className="font-medium">کد سری *</span>

              <input
                required
                maxLength={100}
                value={batchCode}
                onChange={(event) => {
                  setBatchCode(event.target.value);

                  setAllocationConfirmed(false);
                }}
                className={inputClass}
              />
            </label>

            {/*
             * ==================================
             * 31.2. EXPIRY DATE
             * ==================================
             */}

            <div className="space-y-2 text-sm text-ink">
              <span className="block font-medium">تاریخ انقضا (شمسی) *</span>

              <PersianExpiryDatePicker
                value={expiresOn}
                onChange={(nextGregorianDate) => {
                  setExpiresOn(nextGregorianDate);
                  setAllocationConfirmed(false);
                }}
              />
            </div>

            {/*
             * ==================================
             * 31.3. SELLABLE
             * ==================================
             */}

            <label className="flex items-center gap-3 rounded-xl border border-border p-4 text-sm text-ink">
              <input
                type="checkbox"
                checked={sellable}
                onChange={(event) => {
                  setSellable(event.target.checked);

                  setAllocationConfirmed(false);
                }}
                className="size-4 accent-brand"
              />
              فروش این سری مجاز باشد
            </label>

            {/*
             * ==================================
             * 31.4. REASON
             * ==================================
             */}

            <label className="block space-y-2 text-sm text-ink">
              <span className="font-medium">دلیل تغییر *</span>

              <textarea
                required
                rows={3}
                maxLength={1000}
                value={editReason}
                onChange={(event) => setEditReason(event.target.value)}
                className={`${inputClass} py-3`}
              />
            </label>

            {/*
             * ==================================
             * 31.5. ALLOCATION WARNING
             * ==================================
             */}

            {hasAllocations && metadataChanged && (
              <label className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-950">
                <input
                  type="checkbox"
                  checked={allocationConfirmed}
                  onChange={(event) => setAllocationConfirmed(event.target.checked)}
                  className="mt-1 size-4 shrink-0"
                />
                این سری دارای {formatNumber(allocated)} واحد رزروشده یا متعهد به سفارش است. تغییر
                تاریخ یا مجوز فروش، تخصیص‌های قبلی را خودکار جابه‌جا نمی‌کند و ممکن است هنگام ارسال،
                بررسی مجدد تخصیص لازم باشد.
              </label>
            )}
          </fieldset>

          {/*
           * ====================================
           * 31.6. SUBMIT
           * ====================================
           */}

          <button
            type="submit"
            disabled={
              formDisabled ||
              Boolean(pending) ||
              editOutcomeUncertain ||
              !metadataChanged ||
              (hasAllocations && !allocationConfirmed)
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy && <RefreshCw size={17} className="animate-spin" aria-hidden="true" />}

            {busy ? "در حال ذخیره..." : "ذخیره مشخصات سری"}
          </button>

          <p className="text-xs leading-6 text-muted">
            برای تغییر تاریخ انقضا از اصلاح اطلاعات اشتباه استفاده کنید؛ محموله تازه با تاریخ متفاوت
            باید سری مستقل داشته باشد.
          </p>
        </form>
      )}
    </>
  );
}
