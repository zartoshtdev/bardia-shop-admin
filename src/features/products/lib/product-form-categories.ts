import type { CategoryOption } from "../types/product-form-types";

export function getCategoryLabel(
  category: CategoryOption,
  byId: ReadonlyMap<string, CategoryOption>,
): string {
  const names: string[] = [];
  const visited = new Set<string>();

  let current:
    | CategoryOption
    | undefined = category;

  while (
    current &&
    !visited.has(current.id)
  ) {
    visited.add(current.id);
    names.unshift(current.name);

    current = current.parent_id
      ? byId.get(current.parent_id)
      : undefined;
  }

  return names.join(" / ");
}
