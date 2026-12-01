import { ApiError } from "@/shared/lib/api/api-error";

/*
 * ==================================================
 * 07. ERROR HANDLING
 * ==================================================
 */

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "نشست مدیریت معتبر نیست. دوباره وارد پنل شوید.";
    }

    if (error.status === 429) {
      return "تعداد درخواست‌ها زیاد بوده است. کمی بعد دوباره تلاش کنید.";
    }

    if (error.status === 400) {
      return "پارامترهای درخواست معتبر نیستند.";
    }

    return "دریافت تاریخچه با خطا مواجه شد. لطفاً دوباره تلاش کنید.";
  }

  return "ارتباط با سرور برقرار نشد.";
}
