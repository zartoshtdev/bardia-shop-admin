import { ApiError } from "@/shared/lib/api/api-error";

/*
 * ==================================================
 * 05. API ERROR MESSAGE
 * ==================================================
 */

export function getErrorMessage(
  error: unknown,
): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "نشست مدیریت معتبر نیست؛ دوباره وارد شوید.";
    }

    return error.message;
  }

  return "در ارتباط با سرور مشکلی رخ داد.";
}

/*
 * ==================================================
 * 06. DEFINITIVE ADJUSTMENT REJECTION
 * ==================================================
 *
 * Network failures, server failures and
 * ambiguous conflicts are NOT definitive.
 *
 * For those cases, preserve operation_id.
 */

export function isDefinitivelyRejected(
  error: unknown,
): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }

  if (
    error.status === 400 ||
    error.status === 401 ||
    error.status === 403 ||
    error.status === 404 ||
    error.status === 422
  ) {
    return true;
  }

  /*
   * The documented physical-stock guard
   * rejects the transaction before changing
   * inventory.
   */

  if (
    error.status === 409 &&
    error.message.includes(
      "Physical stock cannot be below allocated stock or above the limit",
    )
  ) {
    return true;
  }

  return false;
}

/*
 * ==================================================
 * 07. UNKNOWN PUT OUTCOME
 * ==================================================
 *
 * PUT has no operation_id.
 *
 * Never automatically replay metadata edits
 * when the outcome is uncertain.
 */

export function hasUncertainOutcome(
  error: unknown,
): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }

  return (
    error.status === null ||
    error.status === 408 ||
    error.status === 429 ||
    error.status >= 500 ||
    error.code === "RETRY" ||
    error.code === "INVALID_RESPONSE"
  );
}
