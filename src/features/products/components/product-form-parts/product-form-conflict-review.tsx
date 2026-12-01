"use client";

import type { ProductDetail } from "../../schemas/product-schema";

type Props = {
stale: boolean;
  currentDetail: ProductDetail | null;
  latestFromServer: ProductDetail | null;
  loadLatestVersion: () => Promise<void>;
  adoptLatestVersion: () => void;
};

export function ProductFormConflictReview({
  stale, currentDetail, latestFromServer, loadLatestVersion, adoptLatestVersion
}: Props) {
  return (
    <>
        {/* Conflict review: preserve unsaved values until user explicitly adopts server data. */}
        {stale && (
          <section className="space-y-4 rounded-2xl border border-amber-300 bg-amber-50 p-5">
            <h2 className="font-bold text-amber-900">
              تعارض نسخه محصول
            </h2>

            <p className="text-sm leading-7 text-amber-900">
              تغییرات شما هنوز داخل فرم هستند،
              اما نسخه سرور جدیدتر است.
              این فرم بدون تأیید شما بازنویسی نمی‌شود.
            </p>

            <p className="text-sm text-amber-900">
              نسخه هنگام شروع ویرایش:{" "}
              {currentDetail?.version}
            </p>

            {latestFromServer && (
              <div className="space-y-2 text-sm text-amber-900">
                <p>
                  نسخه فعلی سرور:{" "}
                  {latestFromServer.version}
                </p>

                <p>
                  نام فعلی سرور:{" "}
                  {latestFromServer.name}
                </p>

                <p>
                  وضعیت فعلی سرور:{" "}
                  {latestFromServer.status}
                </p>

                <p>
                  تعداد تنوع‌های سرور:{" "}
                  {
                    latestFromServer
                      .variants.length
                  }
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  void loadLatestVersion()
                }
                className="min-h-11 rounded-xl border border-amber-400 px-4 text-sm"
              >
                بررسی نسخه فعلی سرور
              </button>

              {latestFromServer && (
                <button
                  type="button"
                  onClick={
                    adoptLatestVersion
                  }
                  className="min-h-11 rounded-xl bg-amber-900 px-4 text-sm text-white"
                >
                  جایگزینی فرم با نسخه جدید
                </button>
              )}
            </div>
          </section>
        )}
    </>
  );
}
