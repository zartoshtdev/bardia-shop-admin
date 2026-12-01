import {
  ApiError,
} from "@/shared/lib/api/api-error";

/*
 * ==================================================
 * 05. ERROR MESSAGE
 * ==================================================
 */

export function getInventoryErrorMessage(
  error: unknown,
): string {

  if (error instanceof ApiError) {

    if (error.status === 401) {
      return "نشست مدیریت معتبر نیست. دوباره وارد پنل شوید.";
    }

    return error.message;
  }

  return "دریافت اطلاعات انبار انجام نشد. لطفاً دوباره تلاش کنید.";
}
