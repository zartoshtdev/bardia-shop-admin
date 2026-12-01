import { useSyncExternalStore } from "react";

/**
 * Browser connectivity is a preflight signal,
 * not proof that the backend is reachable.
 */
export function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);

  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};

export function useBrowserOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !isBrowserOffline(),
    () => true,
  );
}

export const offlineMessage =
  "اتصال اینترنت قطع است. تا برقراری مجدد اتصال، " +
  "هیچ درخواست تولید، بارگذاری تصویر یا بررسی وضعیت ارسال نمی‌شود.";

export function connectionErrorMessage(error: unknown): string | null {
  if (isBrowserOffline()) {
    return offlineMessage;
  }

  if (error && typeof error === "object") {
    const candidate = error as {
      status?: unknown;
      code?: unknown;
    };

    if (
      candidate.status === null ||
      candidate.code === "NETWORK_ERROR" ||
      candidate.code === "TIMEOUT"
    ) {
      return (
        "ارتباط با سرور برقرار نشد یا پاسخ آن به‌موقع نرسید. " +
        "اتصال اینترنت و سرور را بررسی کنید؛ " +
        "اگر نتیجه درخواست قبلی نامشخص است، " +
        "از ایجاد درخواست تکراری خودداری کنید."
      );
    }
  }

  if (error instanceof TypeError) {
    return "ارتباط با سرور برقرار نشد. " + "اتصال اینترنت و دسترسی به سرور را بررسی کنید.";
  }

  return null;
}
