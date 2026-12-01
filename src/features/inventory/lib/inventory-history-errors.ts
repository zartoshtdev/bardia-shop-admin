import {
  ApiError,
} from "@/shared/lib/api/api-error";

/*
 * ==================================================
 * 06. ERROR MESSAGE
 * ==================================================
 */

export function getErrorMessage(
  error: unknown,
): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "نشست مدیریت معتبر نیست. دوباره وارد پنل شوید.";
    }

    return error.message;
  }

  return "دریافت تاریخچه انبار انجام نشد. دوباره تلاش کنید.";
}
