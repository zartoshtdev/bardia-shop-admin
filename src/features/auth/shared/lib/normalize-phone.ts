import { toAsciiDigits } from "@/shared/lib/i18n/digits";

/**
 * Normalize an Iranian mobile number for owner login.
 * Never use this function for passwords.
 */
export function normalizeOwnerPhone(value: string): string {
  const compact = toAsciiDigits(value).replace(/[\s-]/g, "");

  if (compact.startsWith("+98")) {
    return `0${compact.slice(3)}`;
  }

  return compact;
}