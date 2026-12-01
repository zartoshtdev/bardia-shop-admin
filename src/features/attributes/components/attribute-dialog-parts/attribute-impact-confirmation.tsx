"use client";

import {
  AlertTriangle,
} from "lucide-react";

import type {
  AttributeFormDraft,
} from "../../shared/lib/attribute-form";

type Props = {
  draft: AttributeFormDraft;
  sourceCategoryName: string;
  affectedCount: number;
  confirmed: boolean;
  busy: boolean;
  blocked: boolean;
  setConfirmed: (value: boolean) => void;
};

export function AttributeImpactConfirmation({
  draft,
  sourceCategoryName,
  affectedCount,
  confirmed,
  busy,
  blocked,
  setConfirmed,
}: Props) {
  return (
    <>
          <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={20}
                aria-hidden="true"
                className="mt-1 shrink-0 text-amber-700"
              />

              <div className="space-y-2 text-sm leading-7 text-amber-950">
                <p className="font-bold">
                  تأثیر تغییرات بر دسته‌ها و محصولات
                </p>

                <p>
                  این تعریف متعلق به
                  «{sourceCategoryName}» است و
                  می‌تواند بر{" "}
                  {affectedCount.toLocaleString(
                    "fa-IR",
                  )}{" "}
                  دسته، شامل دسته مبدأ و
                  زیرشاخه‌های آن، اثر بگذارد.
                </p>

                <p>
                  تغییر نوع، گزینه‌ها، اجباری‌بودن
                  یا وضعیت ویژگی ممکن است با داده‌های
                  محصولات موجود ناسازگار باشد.
                  بک‌اند سازگاری تغییر را بررسی
                  می‌کند و در صورت ناسازگاری،
                  ذخیره را رد می‌کند.
                </p>

                {!draft.active && (
                  <p className="font-semibold">
                    با این تنظیم، ویژگی بازنشسته
                    می‌شود. مقادیر قدیمی محصولات
                    به‌صورت خودکار حذف نخواهند شد.
                  </p>
                )}
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 text-sm leading-7 text-amber-950">
              <input
                type="checkbox"
                checked={confirmed}
                disabled={busy || blocked}
                onChange={(event) =>
                  setConfirmed(event.target.checked)
                }
                className="mt-1 size-4 accent-amber-700"
              />

              <span>
                اثر احتمالی این عملیات بر
                دسته‌های زیرمجموعه و محصولات
                را بررسی کرده‌ام و می‌خواهم
                عملیات انجام شود.
              </span>
            </label>
          </div>
    </>
  );
}
