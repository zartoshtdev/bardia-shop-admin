import { ApiError } from "@/shared/lib/api/api-error";

/*
 * ==================================================
 * 05. UNCERTAIN MUTATION RESULT
 * ==================================================
 */

export function isUncertain(
  error: unknown,
): boolean {

  return (
    !(error instanceof ApiError) ||
    error.status === null ||
    error.status >= 500 ||
    error.code === "RETRY"
  );
}

/*
 * ==================================================
 * 06. ERROR MESSAGES
 * ==================================================
 */

export function getErrorMessage(
  error: unknown,
): string {

  if (error instanceof ApiError) {

    if (error.code === "DUPLICATE") {
      return (
        "این کد سری برای همین تنوع تکراری است. " +
        "برای افزایش همان سری، از اصلاح موجودی استفاده کنید."
      );
    }

    return error.message;
  }

  return "ارتباط با سرور برقرار نشد.";
}
