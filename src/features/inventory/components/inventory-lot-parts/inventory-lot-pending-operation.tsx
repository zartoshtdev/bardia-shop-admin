"use client";

import {
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import type {
  PendingInventoryAdjustment,
} from "../../shared/lib/pending-inventory-adjustment";

type Props = {
  pending: PendingInventoryAdjustment | null;
  finished: boolean;
  busy: boolean;
  disabled: boolean;
  storageError: string | null;

  sendAdjustment: (
    operation: PendingInventoryAdjustment,
  ) => Promise<void>;
};

export function InventoryLotPendingOperation({
  pending,
  finished,
  busy,
  disabled,
  storageError,
  sendAdjustment,
}: Props) {
  return (
    <>
        {/*
         * ==========================================
         * 29. PENDING OPERATION RECOVERY
         * ==========================================
         */}

        {pending && !finished && (
          <section className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
            <div className="flex items-start gap-2 text-amber-900">
              <AlertTriangle
                size={20}
                className="mt-1 shrink-0"
                aria-hidden="true"
              />

              <div>
                <h3 className="text-sm font-bold">
                  اصلاحی با نتیجه نامشخص پیدا شد
                </h3>

                <p className="mt-2 text-sm leading-7">
                  برای جلوگیری از کاهش یا افزایش
                  تکراری، ثبت عملیات جدید برای
                  این سری قفل شده است.
                </p>
              </div>
            </div>

            <dl className="space-y-2 text-sm text-amber-950">
              <div>
                <dt className="font-semibold">
                  مقدار تغییر
                </dt>

                <dd dir="ltr">
                  {pending.payload.delta > 0
                    ? "+"
                    : ""}
                  {pending.payload.delta}
                </dd>
              </div>

              <div>
                <dt className="font-semibold">
                  دلیل
                </dt>

                <dd className="break-words">
                  {pending.payload.reason}
                </dd>
              </div>

              <div>
                <dt className="font-semibold">
                  شناسه عملیات
                </dt>

                <dd
                  dir="ltr"
                  className="break-all text-xs"
                >
                  {pending.payload.operation_id}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={
                busy ||
                disabled ||
                Boolean(storageError)
              }
              onClick={() =>
                void sendAdjustment(
                  pending,
                )
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                aria-hidden="true"
                className={
                  busy
                    ? "animate-spin"
                    : ""
                }
              />

              ارسال مجدد دقیقاً همان عملیات
            </button>

            <p className="text-xs leading-6 text-amber-900">
              این دکمه شناسه یا مقدار جدید
              نمی‌سازد. بک‌اند در صورت اجرای
              قبلی، همان نتیجه را بازمی‌گرداند.
            </p>
          </section>
        )}
    </>
  );
}
