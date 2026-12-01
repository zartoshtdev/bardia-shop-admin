/*
 * ==================================================
 * 04. PARSE POSITIVE INTEGER
 * ==================================================
 *
 * Accept Persian, Arabic and English digits.
 */

export function parsePositiveInteger(
  raw: string,
): number | null {
  const normalized = raw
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

  if (!/^[0-9]+$/.test(normalized)) {
    return null;
  }

  const value = Number(normalized);

  if (
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 1_000_000
  ) {
    return null;
  }

  return value;
}
