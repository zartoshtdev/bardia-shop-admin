import { ApiError } from "@/shared/lib/api/api-error";

import { MediaValidationError, uploadProductImage } from "@/features/products/api/media-api";

export async function uploadGenerationCover(file: File): Promise<string> {
  const response = await uploadProductImage(file);

  return response.id;
}

export function explainGenerationCoverUploadError(
  error: unknown,
  prefix = "آپلود تصویر شاخص انجام نشد و تولید مقاله آغاز نشد. ",
): string {
  if (error instanceof MediaValidationError) {
    return prefix + error.message;
  }

  if (error instanceof ApiError) {
    if (error.status === 401) {
      return prefix + "نشست مدیریت منقضی شده است؛ دوباره وارد شوید.";
    }

    if (error.status === 403) {
      return prefix + "دسترسی بارگذاری تصویر ندارید.";
    }

    if (error.status === 413) {
      return prefix + "حجم تصویر از محدودیت مجاز بیشتر است (حداکثر ۵ مگابایت).";
    }

    if (error.status === 415) {
      return prefix + "فرمت تصویر پشتیبانی نمی‌شود؛ PNG، JPEG یا WebP انتخاب کنید.";
    }

    if (error.status === 400) {
      return prefix + "فایل تصویر نامعتبر است؛ تصویر دیگری امتحان کنید.";
    }

    if (error.status === 429) {
      return prefix + "تعداد درخواست‌های آپلود بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید.";
    }

    if (error.code === "TIMEOUT" || error.code === "NETWORK_ERROR") {
      return (
        prefix +
        "ارتباط با سرور قطع شد یا مهلت پاسخ تمام شد؛ " +
        "نتیجه ذخیره تصویر نامشخص است. " +
        "دوباره وضعیت ارتباط را بررسی کنید."
      );
    }

    if (error.code === "INVALID_RESPONSE") {
      return prefix + "پاسخ سرویس بارگذاری تصویر معتبر نیست.";
    }

    if (error.status !== null && error.status >= 500) {
      return prefix + "سرویس بارگذاری تصویر در سرور با خطا مواجه شد؛ بعداً تلاش کنید.";
    }
  }

  return prefix + "فایل ارسال نشد یا پاسخ معتبر دریافت نشد؛ دوباره تلاش کنید.";
}
