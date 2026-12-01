/*
 * ==================================================
 * 04. TEHRAN TODAY
 * ==================================================
 *
 * Backend expiry checks use Asia/Tehran.
 *
 * Return Gregorian YYYY-MM-DD so date-only
 * strings can be compared reliably.
 */

export function tehranToday(): string {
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

  const getPart = (
    type: string,
  ) =>
    parts.find(
      (part) => part.type === type,
    )?.value ?? "";

  return [
    getPart("year"),
    getPart("month"),
    getPart("day"),
  ].join("-");
}

/*
 * ==================================================
 * 05. ADD CALENDAR DAYS
 * ==================================================
 *
 * Dates here are date-only Gregorian values.
 *
 * UTC is used only for calendar arithmetic.
 * It does NOT determine Tehran's current date.
 *
 * Example:
 *
 * today = 2026-10-15
 * warningDays = 30
 *
 * Result = 2026-11-14
 */

export function addCalendarDays(
  date: string,
  days: number,
): string {
  const [
    year,
    month,
    day,
  ] = date
    .split("-")
    .map(Number);

  const result = new Date(
    Date.UTC(
      year,
      month - 1,
      day + days,
    ),
  );

  return result
    .toISOString()
    .slice(0, 10);
}
