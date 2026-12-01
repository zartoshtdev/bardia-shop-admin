export const numberFormatter =
  new Intl.NumberFormat("fa-IR");

export const refreshTimeFormatter =
  new Intl.DateTimeFormat(
    "fa-IR",
    {
      timeZone: "Asia/Tehran",

      hour: "2-digit",

      minute: "2-digit",

      second: "2-digit",
    },
  );
