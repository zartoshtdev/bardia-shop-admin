import type { Category } from "@/features/categories/schemas/category-schema";

import type {
  AttributeDefinition,
  AttributeInput,
  AttributeKind,
} from "../../schemas/attribute-schema";

export type AttributeFormDraft = {
  key: string;
  label: string;
  kind: AttributeKind;
  choices: string[];
  unit: string;
  required: boolean;
  filterable: boolean;
  is_variant: boolean;
  active: boolean;
  position: string;
};

export function createAttributeFormDraft(
  attribute: AttributeDefinition | null = null,
): AttributeFormDraft {
  return {
    key: attribute?.key ?? "",
    label: attribute?.label ?? "",
    kind: attribute?.kind ?? "text",
    choices: [...(attribute?.choices ?? [])],
    unit: attribute?.unit ?? "",
    required: attribute?.required ?? false,
    filterable: attribute?.filterable ?? false,
    is_variant: attribute?.is_variant ?? false,
    active: attribute?.active ?? true,
    position: String(attribute?.position ?? 0),
  };
}

export function parseAttributePosition(
  value: string,
): number {
  const normalized = value
    .trim()
    .replace(/[۰-۹]/g, (digit) =>
      String(digit.charCodeAt(0) - 0x06f0),
    )
    .replace(/[٠-٩]/g, (digit) =>
      String(digit.charCodeAt(0) - 0x0660),
    );

  if (!/^[0-9]+$/.test(normalized)) {
    return Number.NaN;
  }

  return Number(normalized);
}

export function isChoiceAttributeKind(
  kind: AttributeKind,
): boolean {
  return kind === "select" || kind === "multiselect";
}

/**
 * Builds the exact payload accepted by the backend.
 *
 * For edits, category_id and key always come from the
 * original definition, never from editable form fields.
 */
export function toAttributeInput(
  selectedCategoryId: string,
  original: AttributeDefinition | null,
  draft: AttributeFormDraft,
): AttributeInput {
  return {
    category_id:
      original?.category_id ?? selectedCategoryId,

    key: original?.key ?? draft.key,

    label: draft.label,

    kind: draft.kind,

    choices: isChoiceAttributeKind(draft.kind)
      ? [...draft.choices]
      : [],

    unit:
      draft.unit.trim() === ""
        ? null
        : draft.unit,

    required: draft.required,

    filterable: draft.filterable,

    is_variant: draft.is_variant,

    active: draft.active,

    position: parseAttributePosition(draft.position),
  };
}

export function isAttributeUnchanged(
  original: AttributeDefinition,
  input: AttributeInput,
): boolean {
  return (
    original.category_id === input.category_id &&
    original.key === input.key &&
    original.label === input.label &&
    original.kind === input.kind &&
    original.unit === input.unit &&
    original.required === input.required &&
    original.filterable === input.filterable &&
    original.is_variant === input.is_variant &&
    original.active === input.active &&
    original.position === input.position &&
    original.choices.length === input.choices.length &&
    original.choices.every(
      (choice, index) =>
        choice === input.choices[index],
    )
  );
}

/**
 * Counts categories potentially affected by an
 * attribute defined on sourceCategoryId.
 *
 * Includes the source category itself and all descendants.
 * It does not claim that every category has products.
 */
export function countAffectedCategories(
  sourceCategoryId: string,
  categories: readonly Category[],
): number {
  const byId = new Map(
    categories.map((category) => [
      category.id,
      category,
    ]),
  );

  if (!byId.has(sourceCategoryId)) {
    return 0;
  }

  const childrenByParent = new Map<
    string,
    string[]
  >();

  for (const category of categories) {
    if (category.parent_id === null) {
      continue;
    }

    const children =
      childrenByParent.get(category.parent_id) ?? [];

    children.push(category.id);

    childrenByParent.set(
      category.parent_id,
      children,
    );
  }

  const visited = new Set<string>();

  const stack = [sourceCategoryId];

  while (stack.length > 0) {
    const id = stack.pop()!;

    if (visited.has(id)) {
      continue;
    }

    visited.add(id);

    for (const childId of
      childrenByParent.get(id) ?? []) {
      if (!visited.has(childId)) {
        stack.push(childId);
      }
    }
  }

  return visited.size;
}