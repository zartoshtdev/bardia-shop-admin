import { ApiError } from "@/shared/lib/api/api-error";
import type { ArticleDetail } from "./schema";

import type { PublicationAction } from "./publication-schema";

export type Action = PublicationAction | "delete";

export function actionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "TIMEOUT") {
      return "مهلت پاسخ‌گویی سرور تمام شد؛ پیش از تلاش دوباره وضعیت مقاله را بررسی کنید.";
    }

    if (error.code === "NETWORK_ERROR") {
      return "ارتباط با سرور برقرار نشد؛ اتصال را بررسی و وضعیت مقاله را دوباره دریافت کنید.";
    }

    if (error.code === "ABORTED") {
      return "درخواست لغو شد.";
    }

    if (error.code === "INVALID_RESPONSE") {
      return "پاسخ سرور معتبر نیست؛ پیش از تکرار عملیات وضعیت مقاله را بررسی کنید.";
    }
    if (error.status === 401) {
      return "نشست مدیریت منقضی شده است؛ دوباره وارد شوید.";
    }

    if (error.status === 404) {
      return "مقاله پیدا نشد.";
    }

    if (error.status === 429) {
      return "محدودیت درخواست‌ها فعال شده است.";
    }

    if (error.status === 409) {
      switch (error.code) {
        case "VERSION_CONFLICT":
          return "تعارض نسخه؛ اطلاعات سرور را دوباره بررسی کنید.";

        case "ARTICLE_NOT_READY":
          return "مقاله آماده انتشار نیست؛ اعتبارسنجی را بررسی کنید.";

        case "UNPUBLISH_REQUIRED":
          return "قبل از حذف، مقاله را از انتشار خارج کنید.";

        case "CANCEL_SCHEDULE_REQUIRED":
          return "قبل از حذف، زمان‌بندی را لغو کنید.";
      }

      return "عملیات با وضعیت فعلی مقاله در تعارض است.";
    }

    if (error.status === 400) {
      return "اطلاعات درخواست معتبر نیست.";
    }
  }

  return "درخواست انجام نشد؛ وضعیت سرور را بررسی کنید.";
}

export function uncertain(error: unknown): boolean {
  return (
    !(error instanceof ApiError) ||
    error.status === null ||
    error.status >= 500 ||
    error.code === "INVALID_RESPONSE"
  );
}

export function confirmAction(action: Action, article: ArticleDetail, when?: string): boolean {
  const revision = article.working_revision_id;

  const text =
    action === "publish"
      ? `نسخه ذخیره‌شده ${revision} منتشر شود؟`
      : action === "schedule"
        ? `نسخه ${revision} برای ${when ?? "زمان انتخاب‌شده"} زمان‌بندی شود؟`
        : action === "cancel"
          ? "زمان‌بندی فعلی لغو شود؟"
          : action === "unpublish"
            ? "مقاله از انتشار خارج شود؟"
            : action === "archive"
              ? "مقاله بایگانی شود؟"
              : "مقاله نرم‌حذف شود؟ این عملیات برگشت عادی ندارد.";

  return window.confirm(text);
}
