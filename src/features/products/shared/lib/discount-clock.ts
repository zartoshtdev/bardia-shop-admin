export type DiscountClockPart = "hour" | "minute";

const LOCAL_DATE_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;

export function updateDiscountClock(value: string, part: DiscountClockPart, next: string): string {
  const match = LOCAL_DATE_TIME.exec(value);

  if (!match) {
    throw new Error("Invalid Tehran local date-time.");
  }

  if (part === "hour" && !/^([01]\d|2[0-3])$/.test(next)) {
    throw new Error("Invalid hour.");
  }

  if (part === "minute" && !/^[0-5]\d$/.test(next)) {
    throw new Error("Invalid minute.");
  }

  const date = match[1];
  const hour = part === "hour" ? next : match[2];
  const minute = part === "minute" ? next : match[3];

  return `${date}T${hour}:${minute}`;
}

export function discountClockParts(value: string): {
  hour: string;
  minute: string;
} {
  const match = LOCAL_DATE_TIME.exec(value);

  return {
    hour: match?.[2] ?? "00",
    minute: match?.[3] ?? "00",
  };
}
