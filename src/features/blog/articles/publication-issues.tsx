"use client";

import type { PublicationValidation } from "./publication-schema";

type Props = {
  value: PublicationValidation | null;
  checking: boolean;
  onCheck(): void;
};

export function PublicationIssues({ value, checking, onCheck }: Props) {
  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">اعتبارسنجی انتشار</h2>

        <button
          type="button"
          className="min-h-10 rounded-xl border border-border px-4 py-2 text-sm disabled:opacity-50"
          disabled={checking}
          onClick={onCheck}
        >
          {checking ? "در حال بررسی..." : "اعتبارسنجی مجدد نسخه ذخیره‌شده"}
        </button>
      </div>

      {value && (
        <>
          <p role="status" className={value.valid ? "text-green-700" : "text-red-700"}>
            {value.valid
              ? "این نسخه از نظر سرور آماده انتشار است."
              : "این نسخه هنوز آماده انتشار نیست."}
          </p>

          <h3 className="font-semibold">خطاهای مسدودکننده ({value.errors.length})</h3>

          {value.errors.length === 0 && <p className="text-sm">خطای مسدودکننده‌ای ثبت نشده است.</p>}

          <ul className="list-inside list-disc space-y-2 text-sm text-red-700">
            {value.errors.map((issue, index) => (
              <li key={`${issue.code}-${index}`}>
                {issue.message}{" "}
                <span dir="ltr" className="break-all">
                  ({issue.field} / {issue.code})
                </span>
              </li>
            ))}
          </ul>

          <h3 className="font-semibold">هشدارهای غیرمسدودکننده ({value.warnings.length})</h3>

          <ul className="list-inside list-disc space-y-2 text-sm text-amber-800">
            {value.warnings.map((issue, index) => (
              <li key={`${issue.code}-${index}`}>
                {issue.message}{" "}
                <span dir="ltr" className="break-all">
                  ({issue.field} / {issue.code})
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
