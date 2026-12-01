import Link from "next/link";

/**
 * Shown instead of the SMS code flow when the store has turned owner codes off.
 */
export function OwnerCodesOffNotice() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">تنظیم رمز با پیامک غیرفعال است</h1>

      <p className="mt-2 text-sm leading-7 text-muted">
        در این فروشگاه رمز عبور پنل مدیریت با پیامک تنظیم یا بازیابی نمی‌شود. برای دریافت رمز تازه
        با پشتیبانی فنی تماس بگیرید.
      </p>

      <Link
        href="/login"
        className="mt-6 inline-block text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand"
      >
        بازگشت به صفحه ورود
      </Link>
    </div>
  );
}
