/*
 * ==================================================
 * 05. FORMATTERS
 * ==================================================
 */

const numberFormatter = new Intl.NumberFormat("fa-IR");

const dateFormatter = new Intl.DateTimeFormat(
  "fa-IR-u-ca-persian",
  {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  },
);

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (digit) =>
    String.fromCharCode(
      digit.charCodeAt(0) - 48 + 0x06f0,
    ),
  );
}

/*
 * ==================================================
 * 09. ORIGINAL REASON
 * ==================================================
 *
 * Reasons may contain Persian, English
 * or mixed text.
 *
 * Always preserve the original reason.
 */

export function getReasonText(reason: string | null): string {
  if (reason === null || reason.trim().length === 0) {
    return "ثبت نشده";
  }

  return reason;
}

/*
 * ==================================================
 * 10. ORIGINAL SNAPSHOT
 * ==================================================
 */

export function formatSnapshot(value: unknown): string {
  if (value === undefined) {
    return "ثبت نشده";
  }

  try {
    return JSON.stringify(value, null, 2) ?? "ثبت نشده";
  } catch {
    return "نمایش این داده امکان‌پذیر نیست.";
  }
}
