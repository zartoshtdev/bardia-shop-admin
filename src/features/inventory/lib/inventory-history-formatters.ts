const numberFormatter =
  new Intl.NumberFormat("fa-IR");

const dateFormatter =
  new Intl.DateTimeFormat(
    "fa-IR",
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

/*
 * ==================================================
 * 04. FORMAT HELPERS
 * ==================================================
 */

export function formatNumber(
  value: number,
): string {
  return numberFormatter.format(
    value,
  );
}

export function formatDate(
  value: string,
): string {
  return dateFormatter.format(
    new Date(value),
  );
}

export function formatJson(
  value: unknown,
): string {
  return (
    JSON.stringify(
      value,
      null,
      2,
    ) ?? "null"
  );
}
