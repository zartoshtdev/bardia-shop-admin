"use client";

type Props = {
  loading: boolean;
  refreshHistory: () => void;
};

export function AuditPageHeader({
  loading,
  refreshHistory,
}: Props) {
  return (
    <>
      {/* ===========================================
          PAGE HEADER
      =========================================== */}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-ink">
              تاریخچه فعالیت‌ها
            </h1>

            <p className="mt-2 max-w-3xl text-sm leading-7 text-muted">
              مشاهده رویدادهای ثبت‌شده
              فروشگاه، تغییرات مدیریتی،
              سفارش‌ها، انبار و سایر بخش‌ها.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshHistory}
            disabled={loading}
            className="min-h-11 rounded-xl border border-border px-4 text-sm font-medium text-ink disabled:opacity-50"
          >
            بازخوانی تاریخچه
          </button>
        </div>

        <p className="mt-5 rounded-xl bg-canvas p-4 text-xs leading-7 text-muted">
          فقط رویدادهایی نمایش داده می‌شوند
          که توسط سیستم ثبت شده‌اند.
          زمان‌ها به وقت تهران هستند.
        </p>
      </section>
    </>
  );
}
