/**
 * Normalize Persian and Arabic digits to ASCII.
 *
 * Suitable for phone numbers and OTP inputs.
 *
 * Never apply this transformation to passwords.
 */
export function toAsciiDigits(value: string): string {
  return value.replace(
    /[\u06f0-\u06f9\u0660-\u0669]/g,
    (digit) => {
      const code = digit.charCodeAt(0);

      const numeric =
        code >= 0x06f0
          ? code - 0x06f0
          : code - 0x0660;

      return String(numeric);
    },
  );
}