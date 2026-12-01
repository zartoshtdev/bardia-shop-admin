"use client";

import { RefreshCw } from "lucide-react";

import type {
  Dispatch,
  FormEvent,
  SetStateAction,
} from "react";

import type {
  PendingInventoryAdjustment,
} from "../../shared/lib/pending-inventory-adjustment";

import type {
  InventoryLotAction,
} from "../../types/inventory-lot-dialog-types";

import {
  inputClass,
  formatNumber,
} from "../../lib/inventory-lot-display";

type Props = {
  mode: InventoryLotAction;
  pending: PendingInventoryAdjustment | null;
  finished: boolean;

  direction: "increase" | "decrease";

  setDirection: Dispatch<
    SetStateAction<"increase" | "decrease">
  >;

  amountText: string;

  setAmountText: Dispatch<
    SetStateAction<string>
  >;

  adjustReason: string;

  setAdjustReason: Dispatch<
    SetStateAction<string>
  >;

  adjustConfirmed: boolean;

  setAdjustConfirmed: Dispatch<
    SetStateAction<boolean>
  >;

  estimatedPhysical: number | null;
  estimateAllowed: boolean;
  allocated: number;
  formDisabled: boolean;
  busy: boolean;

  submitAdjustment: (
    event: FormEvent<HTMLFormElement>,
  ) => Promise<void>;
};

export function InventoryLotAdjustmentForm({
  mode,
  pending,
  finished,
  direction,
  setDirection,
  amountText,
  setAmountText,
  adjustReason,
  setAdjustReason,
  adjustConfirmed,
  setAdjustConfirmed,
  estimatedPhysical,
  estimateAllowed,
  allocated,
  formDisabled,
  busy,
  submitAdjustment,
}: Props) {
  return (
    <>
        {/*
         * ==========================================
         * 30. ADJUSTMENT FORM
         * ==========================================
         */}

        {mode === "adjust" &&
          !pending &&
          !finished && (
            <form
              onSubmit={(event) =>
                void submitAdjustment(
                  event,
                )
              }
              className="space-y-4"
            >
              <fieldset
                disabled={formDisabled}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    اصلاح تعداد فیزیکی
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-muted">
                    مقدار تغییر را وارد کنید؛
                    نه تعداد نهایی موجودی را.
                  </p>
                </div>

                {/*
                 * ==================================
                 * 30.1. DIRECTION
                 * ==================================
                 */}

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border p-3 text-sm text-ink">
                    <input
                      type="radio"
                      name="inventory-direction"
                      checked={
                        direction ===
                        "increase"
                      }
                      onChange={() => {
                        setDirection(
                          "increase",
                        );

                        setAdjustConfirmed(
                          false,
                        );
                      }}
                      className="size-4 accent-brand"
                    />

                    افزایش موجودی
                  </label>

                  <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border p-3 text-sm text-ink">
                    <input
                      type="radio"
                      name="inventory-direction"
                      checked={
                        direction ===
                        "decrease"
                      }
                      onChange={() => {
                        setDirection(
                          "decrease",
                        );

                        setAdjustConfirmed(
                          false,
                        );
                      }}
                      className="size-4 accent-brand"
                    />

                    کاهش موجودی
                  </label>
                </div>

                {/*
                 * ==================================
                 * 30.2. AMOUNT
                 * ==================================
                 */}

                <label className="block space-y-2 text-sm text-ink">
                  <span className="font-medium">
                    مقدار تغییر *
                  </span>

                  <input
                    required
                    inputMode="numeric"
                    value={amountText}
                    onChange={(event) => {
                      setAmountText(
                        event.target.value,
                      );

                      setAdjustConfirmed(
                        false,
                      );
                    }}
                    placeholder="مثلاً ۵"
                    className={inputClass}
                  />
                </label>

                {/*
                 * ==================================
                 * 30.3. ESTIMATED RESULT
                 * ==================================
                 */}

                {estimatedPhysical !== null && (
                  <div
                    className={`rounded-xl border p-4 ${
                      estimateAllowed
                        ? "border-border bg-canvas"
                        : "border-red-200 bg-red-50"
                    }`}
                  >
                    <p className="text-xs text-muted">
                      مانده فیزیکی تخمینی
                    </p>

                    <p className="mt-2 text-xl font-bold text-ink">
                      {formatNumber(
                        estimatedPhysical,
                      )}
                    </p>

                    <p className="mt-2 text-xs leading-6 text-muted">
                      حداقل تخصیص ثبت‌شده در
                      این نمایش:{" "}
                      {formatNumber(
                        allocated,
                      )}
                    </p>

                    {!estimateAllowed && (
                      <p className="mt-2 text-sm text-red-700">
                        این تغییر با وضعیت
                        نمایش‌داده‌شده موجودی
                        سازگار نیست.
                      </p>
                    )}

                    <p className="mt-2 text-xs text-muted">
                      این عدد فقط پیش‌نمایش است؛
                      نتیجه واقعی را بک‌اند
                      تعیین می‌کند.
                    </p>
                  </div>
                )}

                {/*
                 * ==================================
                 * 30.4. REASON
                 * ==================================
                 */}

                <label className="block space-y-2 text-sm text-ink">
                  <span className="font-medium">
                    دلیل اصلاح *
                  </span>

                  <textarea
                    required
                    rows={3}
                    maxLength={1000}
                    value={adjustReason}
                    onChange={(event) => {
                      setAdjustReason(
                        event.target.value,
                      );

                      setAdjustConfirmed(
                        false,
                      );
                    }}
                    placeholder="مثلاً اصلاح شمارش، کالای آسیب‌دیده یا ورود تکمیلی"
                    className={`${inputClass} py-3`}
                  />
                </label>

                {/*
                 * ==================================
                 * 30.5. CONFIRMATION
                 * ==================================
                 */}

                <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950">
                  <input
                    type="checkbox"
                    checked={
                      adjustConfirmed
                    }
                    onChange={(event) =>
                      setAdjustConfirmed(
                        event.target.checked,
                      )
                    }
                    className="mt-1 size-4 shrink-0"
                  />

                  تأیید می‌کنم که مقدار
                  واردشده، میزان افزایش یا
                  کاهش واقعی موجودی فیزیکی
                  همین سری است.
                </label>
              </fieldset>

              {/*
               * ====================================
               * 30.6. SUBMIT
               * ====================================
               */}

              <button
                type="submit"
                disabled={
                  formDisabled ||
                  !adjustConfirmed ||
                  !estimateAllowed
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy && (
                  <RefreshCw
                    size={17}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}

                {busy
                  ? "در حال ثبت اصلاح..."
                  : "ثبت اصلاح موجودی"}
              </button>
            </form>
          )}
    </>
  );
}
