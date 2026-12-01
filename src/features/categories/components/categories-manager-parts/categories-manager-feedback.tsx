"use client";

import type {
  Category,
} from "../../schemas/category-schema";

import type {
  Notice,
} from "../../types/categories-manager-types";

type Props = {
  notice: Notice | null;
  loadError: string | null;
  categories: Category[];
};

export function CategoriesManagerFeedback({
  notice,
  loadError,
  categories,
}: Props) {
  return (
    <>
      {/* Confirmed mutation outcome and refresh warnings. */}
      {notice && (
        <div
          role="status"
          className={[
            "rounded-xl border px-4 py-3 text-sm leading-7",
            notice.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-200 bg-amber-50 text-amber-900",
          ].join(" ")}
        >
          {notice.text}
        </div>
      )}

      {/* Loading failures do not silently permit stale-data mutations. */}
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
        >
          <strong>
            خطا در دریافت دسته‌بندی‌ها:
          </strong>{" "}
          {loadError}

          {categories.length > 0 && (
            <p className="mt-2">
              اطلاعات نمایشی ممکن است قدیمی باشد.
              عملیات تغییردهنده تا بازخوانی موفق
              غیرفعال است.
            </p>
          )}
        </div>
      )}
    </>
  );
}
