/*
 * ==================================================
 * 02. FORMATTERS
 * ==================================================
 */

const numberFormatter =
  new Intl.NumberFormat("fa-IR");

const expiryFormatter =
  new Intl.DateTimeFormat(
    "fa-IR-u-ca-persian",
    {
      timeZone: "Asia/Tehran",

      year: "numeric",

      month: "long",

      day: "numeric",
    },
  );

const createdFormatter =
  new Intl.DateTimeFormat(
    "fa-IR",
    {
      timeZone: "Asia/Tehran",

      year: "numeric",

      month: "2-digit",

      day: "2-digit",

      hour: "2-digit",

      minute: "2-digit",
    },
  );

/*
 * ==================================================
 * 03. FORMAT HELPERS
 * ==================================================
 */

export function formatNumber(
  value: number,
): string {
  return numberFormatter.format(
    value,
  );
}

export function formatExpiry(
  date: string,
): string {
  return expiryFormatter.format(
    new Date(
      `${date}T12:00:00.000Z`,
    ),
  );
}

export function formatCreatedAt(
  date: string,
): string {
  return createdFormatter.format(
    new Date(date),
  );
}
