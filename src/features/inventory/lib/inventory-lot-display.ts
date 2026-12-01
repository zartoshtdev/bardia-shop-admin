/*
 * ==================================================
 * 03. HELPERS
 * ==================================================
 */

export const inputClass =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:border-brand";

const numberFormatter =
  new Intl.NumberFormat("fa-IR");

export function formatNumber(
  value: number,
): string {
  return numberFormatter.format(value);
}
