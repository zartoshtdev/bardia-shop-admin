"use client";

type Props = {
  storageError: string | null;
  error: string | null;
  success: string | null;
};

export function InventoryLotFeedback({
  storageError,
  error,
  success,
}: Props) {
  return (
    <>
        {/*
         * ==========================================
         * 26. STORAGE ERROR
         * ==========================================
         */}

        {storageError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
          >
            {storageError}
          </div>
        )}

        {/*
         * ==========================================
         * 27. GENERAL ERROR
         * ==========================================
         */}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800"
          >
            {error}
          </div>
        )}

        {/*
         * ==========================================
         * 28. SUCCESS MESSAGE
         * ==========================================
         */}

        {success && (
          <div
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-7 text-green-800"
          >
            {success}

            <p className="mt-2 text-xs">
              برای انجام عملیات جدید، این پنجره را
              ببندید و پس از تازه‌سازی جدول،
              دوباره سری را انتخاب کنید.
            </p>
          </div>
        )}
    </>
  );
}
