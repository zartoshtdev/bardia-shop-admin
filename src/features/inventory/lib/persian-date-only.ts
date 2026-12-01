const DAY_MS = 86400000;

const formatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "UTC",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

export type PersianDateParts = {
  year: number;
  month: number;
  day: number;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function gregorianToEpochDay(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(0);

  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return Math.floor(date.getTime() / DAY_MS);
}

export function epochDayToGregorian(epochDay: number): string {
  const date = new Date(epochDay * DAY_MS);

  return [
    String(date.getUTCFullYear()).padStart(4, "0"),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
  ].join("-");
}

export function epochDayToPersian(epochDay: number): PersianDateParts {
  const date = new Date(epochDay * DAY_MS);
  const parts = formatter.formatToParts(date);

  const number = (type: string): number =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    year: number("year"),
    month: number("month"),
    day: number("day"),
  };
}

export function gregorianToPersian(value: string): PersianDateParts | null {
  const epochDay = gregorianToEpochDay(value);

  if (epochDay === null) return null;

  return epochDayToPersian(epochDay);
}

function comparePersian(a: PersianDateParts, b: PersianDateParts): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

export function persianToGregorian(target: PersianDateParts): string | null {
  const { year, month, day } = target;

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1 ||
    year > 3000 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  let low = Math.floor(Date.UTC(year + 620, 0, 1) / DAY_MS);

  let high = Math.floor(Date.UTC(year + 622, 11, 31) / DAY_MS);

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);

    const candidate = epochDayToPersian(middle);

    const comparison = comparePersian(candidate, target);

    if (comparison === 0) {
      return epochDayToGregorian(middle);
    }

    if (comparison < 0) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return null;
}
