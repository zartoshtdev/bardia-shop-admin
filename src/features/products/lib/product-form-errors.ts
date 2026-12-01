import { ApiError } from "@/shared/lib/api/api-error";

export class ImageUploadFailure extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageUploadFailure";
  }
}

export function getErrorMessage(
  error: unknown,
): string {
  if (!(error instanceof ApiError)) {
    return "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.";
  }

  switch (error.code) {
    case "DUPLICATE":
      return "احتمال تکراری بودن SKU یا ترکیب تنوع‌ها وجود دارد.";

    case "IN_USE":
      return "یکی از اطلاعات ارجاعی، مانند برند یا دسته، معتبر نیست.";

    case "RATE_LIMIT":
      return "تعداد درخواست‌ها بیش از حد مجاز است.";

    case "RETRY":
      return "به دلیل تغییر هم‌زمان اطلاعات، عملیات انجام نشد.";

    case "VALIDATION_ERROR":
      return "اطلاعات فرم معتبر نیست.";

    case "INVALID_RESPONSE":
      return "پاسخ دریافتی از سرور معتبر نیست.";
  }

  switch (error.status) {
    case 400:
      return "اطلاعات واردشده پذیرفته نشد.";

    case 403:
      return "مجوز انجام این عملیات را ندارید.";

    case 404:
      return "اطلاعات موردنظر پیدا نشد.";

    case 429:
      return "تعداد درخواست‌ها بیش از حد مجاز است.";

    default:
      return "عملیات ناموفق بود. وضعیت ارتباط با سرور را بررسی کنید.";
  }
}

export function isUnauthorized(
  error: unknown,
): boolean {
  return (
    error instanceof ApiError &&
    error.status === 401
  );
}

export function isOutcomeUncertain(
  error: unknown,
): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }

  return (
    error.status === null ||
    error.status >= 500
  );
}
