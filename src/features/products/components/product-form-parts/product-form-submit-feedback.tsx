"use client";

import { AlertCircle, Save } from "lucide-react";
import type { AttributesState } from "../../types/product-form-types";

type Props = {
uploadMessage: string | null;
  submitError: string | null;
  successMessage: string | null;
  locked: boolean;
  attributesState: AttributesState;
  submitting: boolean;
  isEditing: boolean;
};

export function ProductFormSubmitFeedback({
  uploadMessage, submitError, successMessage, locked, attributesState, submitting, isEditing
}: Props) {
  return (
    <>
        {/* Submission feedback stays outside the disabled fieldset. */}
        {uploadMessage && (
          <div
            role="status"
            className="rounded-xl border border-brand/20 bg-brand/5 p-4 text-sm text-ink"
          >
            {uploadMessage}
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
          >
            <AlertCircle
              size={20}
              className="mt-1 shrink-0"
            />

            <p>{submitError}</p>
          </div>
        )}

        {successMessage && (
          <p
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {successMessage}
          </p>
        )}

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
          <p className="max-w-xl text-xs leading-6 text-muted">
            تصاویر جدید فقط هنگام ذخیره آپلود می‌شوند.
            موجودی در بخش انبار مدیریت می‌شود.
          </p>

          <button
            type="submit"
            disabled={
              locked ||
              attributesState !==
                "ready"
            }
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white disabled:opacity-50"
          >
            <Save size={19} />

            {submitting
              ? "در حال ذخیره..."
              : isEditing
                ? "ذخیره تغییرات"
                : "ثبت محصول"}
          </button>
        </section>
    </>
  );
}
