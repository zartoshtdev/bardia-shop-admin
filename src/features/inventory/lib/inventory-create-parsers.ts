/*
 * ==================================================
 * 03. PERSIAN NUMBER NORMALIZATION
 * ==================================================
 */

export function parseQuantity(
  input: string,
): number | null {

  const digits = input
    .trim()
    .replace(
      /[۰-۹]/g,
      (digit) =>
        String(
          digit.charCodeAt(0) - 0x06f0,
        ),
    )
    .replace(
      /[٠-٩]/g,
      (digit) =>
        String(
          digit.charCodeAt(0) - 0x0660,
        ),
    );

  if (!/^[0-9]+$/.test(digits)) {
    return null;
  }

  const value = Number(digits);

  return Number.isSafeInteger(value)
    ? value
    : null;
}

/*
 * ==================================================
 * 04. CURRENT DAY IN TEHRAN
 * ==================================================
 */

export function todayInTehran(): string {

  const parts =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone: "Asia/Tehran",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      },
    ).formatToParts(
      new Date(),
    );

  const value = (type: string) =>
    parts.find(
      (part) => part.type === type,
    )?.value ?? "";

  return [
    value("year"),
    value("month"),
    value("day"),
  ].join("-");
}
