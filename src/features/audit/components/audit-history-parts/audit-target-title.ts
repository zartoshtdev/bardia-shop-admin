import type {
  AuditOverviewEvent,
} from "../../schemas/audit-overview-schema";

import {
  isRecord,
} from "./audit-event-metadata";

import {
  toPersianDigits,
} from "./audit-formatters";

/*
 * ==================================================
 * 12. HISTORICAL TARGET NAME
 * ==================================================
 *
 * Preserve the previous target detection.
 *
 * The goal is to show the actual name of
 * the changed item whenever it exists
 * in the historical audit snapshots.
 */

const targetNameFields: Record<
  string,
  readonly string[]
> = {
  categories: [
    "category_name",
    "categoryName",
    "category_title",
    "categoryTitle",
    "category_label",
    "deleted_category_name",
    "deletedCategoryName",
    "old_category_name",
    "oldCategoryName",
  ],

  attribute: [
    "attribute_name",
    "attributeName",
    "attribute_title",
    "attributeTitle",
    "attribute_label",
    "attributeLabel",
    "deleted_attribute_name",
    "deletedAttributeName",
    "old_attribute_name",
    "oldAttributeName",
    "feature_name",
    "property_name",
  ],

  brands: [
    "brand_name",
    "brandName",
    "brand_title",
    "deleted_brand_name",
    "old_brand_name",
  ],

  product: [
    "product_name",
    "productName",
    "product_title",
    "productTitle",
    "deleted_product_name",
    "old_product_name",
  ],

  settings: [
    "store_name",
    "storeName",
  ],

  lot: [
    "lot_name",
    "lotName",
  ],

  media: [
    "media_title",
    "mediaTitle",
  ],
};

const commonTargetNameFields = [
  "name",
  "name_fa",
  "nameFa",

  "title",
  "title_fa",
  "titleFa",

  "label",
  "label_fa",
  "labelFa",

  "display_name",
  "displayName",
  "display_name_fa",

  "target_name",
  "targetName",

  "entity_name",
  "entityName",

  "deleted_name",
  "deletedName",

  "old_name",
  "oldName",

  "previous_name",
  "previousName",

  "new_name",
  "newName",

  "store_name",
] as const;

const entityTargetContainers: Record<
  string,
  readonly string[]
> = {
  categories: [
    "category",
    "category_data",
    "categoryData",
    "deleted_category",
    "deletedCategory",
  ],

  attribute: [
    "attribute",
    "attribute_data",
    "attributeData",
    "deleted_attribute",
    "deletedAttribute",
    "feature",
    "property",
  ],

  brands: [
    "brand",
    "brand_data",
    "brandData",
    "deleted_brand",
  ],

  product: [
    "product",
    "product_data",
    "productData",
    "deleted_product",
  ],

  lot: [
    "lot",
    "batch",
  ],

  order: [
    "order",
  ],

  media: [
    "media",
  ],

  settings: [
    "settings",
    "store",
  ],

  owner: [
    "owner",
  ],
};

const commonTargetContainers = [
  "target",
  "target_data",
  "targetData",

  "record",
  "record_data",
  "recordData",

  "item",
  "entity",

  "data",
  "snapshot",

  "before",
  "after",

  "previous",
  "current",

  "old",
  "new",

  "deleted",

  "before_value",
  "after_value",

  "beforeValue",
  "afterValue",

  "old_value",
  "new_value",

  "oldValue",
  "newValue",

  "changes",
  "diff",

  "payload",
  "details",
] as const;

/*
 * 12.1. Validate real names.
 */

function readTargetName(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const name = value.trim();

  if (!name) {
    return null;
  }

  if (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      name,
    )
  ) {
    return null;
  }

  if (/^[0-9۰-۹٠-٩]+$/.test(name)) {
    return null;
  }

  if (
    /^https?:\/\//i.test(name) ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(name) ||
    /^[/\\]/.test(name)
  ) {
    return null;
  }

  return toPersianDigits(name);
}

/*
 * 12.2. Read direct or changed names.
 */

function readNameCandidate(
  value: unknown,
): string | null {
  const directName = readTargetName(value);

  if (directName) {
    return directName;
  }

  if (!isRecord(value)) {
    return null;
  }

  const changeValueFields = [
    "after",
    "new",
    "to",
    "current",
    "value",
    "new_value",
    "newValue",
    "before",
    "old",
    "from",
    "previous",
    "old_value",
    "oldValue",
    "fa",
    "fa_ir",
    "persian",
    "text",
  ];

  for (const field of changeValueFields) {
    const name = readTargetName(value[field]);

    if (name) {
      return name;
    }
  }

  return null;
}

/*
 * 12.3. Read names from explicit changes.
 */

function findNameInChanges(
  value: unknown,
  relevantFields: readonly string[],
): string | null {
  if (!Array.isArray(value)) {
    return null;
  }

  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }

    const changedField =
      item.field ??
      item.key ??
      item.path;

    if (
      typeof changedField !== "string" ||
      !relevantFields.includes(changedField)
    ) {
      continue;
    }

    const candidate =
      item.after ??
      item.new ??
      item.to ??
      item.new_value ??
      item.newValue ??
      item.before ??
      item.old ??
      item.from ??
      item.old_value ??
      item.oldValue;

    const name = readNameCandidate(candidate);

    if (name) {
      return name;
    }
  }

  return null;
}

/*
 * 12.4. Find a name in historical snapshots.
 */

function findHistoricalTargetName(
  value: unknown,
  entity: string,
  depth = 0,
): string | null {
  if (depth > 5) {
    return null;
  }

  if (Array.isArray(value)) {
    if (value.length !== 1) {
      return null;
    }

    return findHistoricalTargetName(
      value[0],
      entity,
      depth + 1,
    );
  }

  if (!isRecord(value)) {
    return null;
  }

  const specificFields =
    targetNameFields[entity] ?? [];

  const relevantNameFields = [
    ...specificFields,
    ...commonTargetNameFields,
  ];

  /*
   * Entity-specific fields first.
   */

  for (const field of specificFields) {
    const name = readNameCandidate(value[field]);

    if (name) {
      return name;
    }
  }

  /*
   * Common fields.
   */

  for (const field of commonTargetNameFields) {
    const name = readNameCandidate(value[field]);

    if (name) {
      return name;
    }
  }

  /*
   * Explicit changes.
   */

  for (const field of ["changes", "diff"]) {
    const changedName = findNameInChanges(
      value[field],
      relevantNameFields,
    );

    if (changedName) {
      return changedName;
    }
  }

  /*
   * Entity-specific nested objects.
   */

  const specificContainers =
    entityTargetContainers[entity] ?? [];

  for (const field of specificContainers) {
    const nested = value[field];

    if (nested === undefined || nested === null) {
      continue;
    }

    const name = findHistoricalTargetName(
      nested,
      entity,
      depth + 1,
    );

    if (name) {
      return name;
    }
  }

  /*
   * Common nested objects.
   */

  for (const field of commonTargetContainers) {
    const nested = value[field];

    if (nested === undefined || nested === null) {
      continue;
    }

    const name = findHistoricalTargetName(
      nested,
      entity,
      depth + 1,
    );

    if (name) {
      return name;
    }
  }

  return null;
}

/*
 * 12.5. Main target title function.
 */

export function getTargetTitle(
  event: AuditOverviewEvent,
): string {
  const isRemoval =
    event.action === "deleted" ||
    event.action === "archived" ||
    event.action.endsWith(".deleted") ||
    event.action.endsWith(".archived");

  const snapshots = isRemoval
    ? [
        event.before_value,
        event.after_value,
      ]
    : [
        event.after_value,
        event.before_value,
      ];

  for (const snapshot of snapshots) {
    const name = findHistoricalTargetName(
      snapshot,
      event.entity,
    );

    if (name) {
      return name;
    }
  }

  switch (event.entity) {
    case "categories":
      return "نام دسته‌بندی ثبت نشده";

    case "attribute":
      return "نام ویژگی ثبت نشده";

    case "brands":
      return "نام برند ثبت نشده";

    case "product":
      return "نام محصول ثبت نشده";

    case "lot":
      return "نام سری انبار ثبت نشده";

    default:
      return "نام مورد ثبت نشده";
  }
}
