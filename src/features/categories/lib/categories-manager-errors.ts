import { ApiError } from "@/shared/lib/api/api-error";

/* ==================== 02. API ERROR MESSAGES ==================== */

/**
 * Converts known API errors into clear Persian messages.
 *
 * ApiError.status can be number or null.
 * Never compare it numerically before checking its type.
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "نشست مدیر معتبر نیست. دوباره وارد حساب شوید.";
    }

    if (error.status === 429) {
      return "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.";
    }

    if (error.code === "DUPLICATE") {
      return "نام این دسته در سطح انتخاب‌شده تکراری است.";
    }

    if (error.code === "IN_USE") {
      return "این عملیات به‌دلیل وجود وابستگی یا ارجاع نامعتبر انجام نشد.";
    }

    if (error.code === "RETRY") {
      return "تداخل هم‌زمان رخ داده است. اطلاعات را دوباره دریافت کنید.";
    }

    if (error.status === 404) {
      return "دسته موردنظر دیگر وجود ندارد. فهرست را بازخوانی کنید.";
    }

    if (error.message.includes("Category cycle")) {
      return "این جابه‌جایی باعث ایجاد چرخه در ساختار دسته‌ها می‌شود.";
    }

    if (error.message.includes("Parent not found")) {
      return "دسته والد انتخاب‌شده دیگر وجود ندارد.";
    }

    if (
      error.message.includes(
        "A category with products must remain a leaf",
      )
    ) {
      return "دسته دارای محصول نمی‌تواند صاحب زیرشاخه شود.";
    }

    if (
      error.message.includes(
        "Moving this category creates duplicate inherited attributes",
      )
    ) {
      return "جابه‌جایی باعث تداخل ویژگی‌های ارث‌رسیده می‌شود. عملیات ذخیره نشد.";
    }

    if (
      error.message.includes("Unknown attribute") ||
      error.message.includes("Incompatible attribute value") ||
      error.message.includes("Missing attribute")
    ) {
      return "این تغییر با ویژگی‌های محصولات موجود سازگار نیست و ذخیره نشد.";
    }

    /*
     * ApiError.status may be null.
     * Type narrowing is required before comparison.
     */
    if (
      typeof error.status === "number" &&
      error.status >= 500
    ) {
      return "در پردازش درخواست مشکلی رخ داده است. وضعیت داده‌ها را بازخوانی کنید.";
    }

    /*
     * A null status means there was no reliable HTTP
     * status available. The mutation outcome may be unknown.
     */
    if (error.status === null) {
      return "ارتباط با سرور با مشکل مواجه شد. نتیجه عملیات ممکن است نامشخص باشد؛ ابتدا اطلاعات را بازخوانی کنید.";
    }

    return error.message;
  }

  if (
    error instanceof Error &&
    /Category cycle|Category parent not found|Duplicate category ID/i.test(
      error.message,
    )
  ) {
    return "ساختار دسته‌بندی‌های دریافت‌شده معتبر نیست.";
  }

  return "در ارتباط با سرور مشکلی رخ داده است.";
}

/* ==================== 03. MUTATION RECONCILIATION POLICY ==================== */

/**
 * Determines whether a failed mutation requires
 * reconciliation with authoritative server data.
 *
 * An unknown status must never be interpreted as
 * proof that a mutation failed.
 */
export function needsReconciliation(
  error: unknown,
): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }

  const status = error.status;

  if (status === null) {
    return true;
  }

  return (
    status >= 500 ||
    status <= 0 ||
    error.code === "RETRY"
  );
}
