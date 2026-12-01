"use client";

import { ArrowRight } from "lucide-react";
import type { ProductDetail } from "../../schemas/product-schema";

type Props = {
isEditing: boolean;
  currentDetail: ProductDetail | null;
  submitting: boolean;
  returnToList: () => void;
};

export function ProductFormHeader({
  isEditing, currentDetail, submitting, returnToList
}: Props) {
  return (
    <>
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-ink">
                {isEditing
                  ? "ویرایش محصول"
                  : "ایجاد محصول جدید"}
              </h1>

              <p className="mt-2 text-sm leading-7 text-muted">
                اطلاعات، تنوع‌ها، تخفیف‌ها و
                تصاویر محصول را مدیریت کنید.
              </p>

              {isEditing &&
                currentDetail && (
                  <p className="mt-2 text-xs text-muted">
                    نسخه محصول:{" "}
                    {currentDetail.version}
                  </p>
                )}
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={returnToList}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm text-ink"
            >
              <ArrowRight size={18} />
              بازگشت به محصولات
            </button>
          </div>
        </section>
    </>
  );
}
