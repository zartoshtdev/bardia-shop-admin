import { ApiError } from "@/shared/lib/api/api-error";

export type OwnerAuthOperation = "login" | "otp" | "password" | "logout";

export function getOwnerAuthErrorMessage(error: unknown, operation: OwnerAuthOperation): string {
  if (!(error instanceof ApiError)) {
    return "خطای غیرمنتظره‌ای رخ داد. دوباره تلاش کنید.";
  }

  if (error.code === "ABORTED") {
    return "درخواست لغو شد.";
  }

  if (error.status === 429 || error.code === "RATE_LIMIT") {
    return "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً بعداً دوباره تلاش کنید.";
  }

  if (error.code === "NETWORK_ERROR" || error.code === "TIMEOUT") {
    if (operation === "password") {
      return "ارتباط قطع شد و نتیجه تغییر رمز مشخص نیست. ممکن است رمز تغییر کرده باشد؛ ابتدا ورود با رمز جدید را امتحان کنید.";
    }

    if (operation === "otp") {
      return "ارتباط با سرور برقرار نشد. وضعیت دریافت پیامک را بررسی کنید و بعداً دوباره تلاش کنید.";
    }

    return "ارتباط با سرور برقرار نشد. اتصال اینترنت و وضعیت سرور را بررسی کنید.";
  }

  if (error.code === "OWNER_OTP_DISABLED") {
    return "تنظیم و بازیابی رمز با پیامک در این فروشگاه غیرفعال است. برای دریافت رمز تازه با پشتیبانی فنی تماس بگیرید.";
  }

  if (operation === "login" && error.status === 401) {
    if (error.message === "Credentials changed") {
      return "اطلاعات ورود تغییر کرده است. با اطلاعات فعلی حساب دوباره وارد شوید.";
    }

    return "شماره موبایل یا رمز عبور نادرست است.";
  }

  if (operation === "otp") {
    if (error.message === "Owner already initialized") {
      return "حساب مدیر قبلاً راه‌اندازی شده است. از صفحه ورود یا بازیابی رمز استفاده کنید.";
    }

    if (error.message === "Initialize owner first") {
      return "ابتدا باید رمز اولیه حساب مدیر تنظیم شود.";
    }

    if (error.code === "SMS_UNAVAILABLE") {
      return "سرویس ارسال پیامک در دسترس نیست. لطفاً بعداً تلاش کنید.";
    }

    if (error.message === "Owner bootstrap required") {
      return "حساب مدیر هنوز در بک‌اند راه‌اندازی نشده است.";
    }
  }

  if (operation === "password") {
    if (error.code === "OTP_INVALID") {
      return "کد تأیید نامعتبر، منقضی‌شده یا قبلاً استفاده شده است.";
    }

    if (error.status === 403) {
      return "وضعیت حساب تغییر کرده و این فرایند دیگر معتبر نیست. باید دوباره شروع کنید.";
    }
  }

  if (error.code === "VALIDATION_ERROR") {
    return "اطلاعات واردشده معتبر نیست. فیلدهای فرم را بررسی کنید.";
  }

  if (error.status !== null && error.status >= 500) {
    return "سرویس موقتاً در دسترس نیست. لطفاً بعداً تلاش کنید.";
  }

  if (operation === "logout") {
    return "خروج از حساب انجام نشد. لطفاً دوباره تلاش کنید.";
  }

  return "انجام درخواست ممکن نشد. لطفاً دوباره تلاش کنید.";
}
