import type { ProductDetail } from "@/features/products/schemas/product-schema";

/*
 * ==================================================
 * 07. VARIANT OPTIONS
 * ==================================================
 */

export function describeOptions(
  options: ProductDetail["variants"][number]["options"],
): string {

  const items = Object.entries(
    options ?? {},
  );

  if (items.length === 0) {
    return "بدون گزینه اضافی";
  }

  return items
    .map(
      ([key, value]) =>
        `${key}: ${
          typeof value === "string"
            ? value
            : JSON.stringify(value)
        }`,
    )
    .join(" | ");
}
