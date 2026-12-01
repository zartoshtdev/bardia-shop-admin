import type {
  Attribute,
  Category,
} from "./category-attribute-test-types";

/*
 * ==========================================
 * STABLE FIXTURE IDENTIFIERS
 * ==========================================
 */

export const ROOT =
  "00000000-0000-4000-8000-000000000101";

export const CHILD =
  "00000000-0000-4000-8000-000000000102";

export const GRANDCHILD =
  "00000000-0000-4000-8000-000000000103";

export const SIBLING =
  "00000000-0000-4000-8000-000000000104";

export const COLOR =
  "00000000-0000-4000-8000-000000000201";

export const SKIN =
  "00000000-0000-4000-8000-000000000202";

export const REMOVED =
  "00000000-0000-4000-8000-000000000999";

export const NOW =
  "2026-10-11T10:00:00.000Z";

/*
 * ==========================================
 * ORIGINAL CATEGORY DATA
 * ==========================================
 */

export const originalCategories =
  (): Category[] => [
    {
      id: ROOT,

      parent_id: null,

      name: "لوازم آرایشی",

      position: 0,

      created_at: NOW,
    },

    {
      id: CHILD,

      parent_id: ROOT,

      name: "آرایش صورت",

      position: 0,

      created_at: NOW,
    },

    {
      id: GRANDCHILD,

      parent_id: CHILD,

      name: "رژ لب",

      position: 0,

      created_at: NOW,
    },

    {
      id: SIBLING,

      parent_id: null,

      name: "مراقبت پوست",

      position: 1,

      created_at: NOW,
    },
  ];

/*
 * ==========================================
 * ORIGINAL ATTRIBUTE DATA
 * ==========================================
 */

export const originalAttributes =
  (): Attribute[] => [
    {
      id: COLOR,

      category_id: ROOT,

      key: "color",

      label: "رنگ مبدأ",

      kind: "select",

      choices: [
        "قرمز",
        "آبی",
      ],

      unit: null,

      required: false,

      filterable: true,

      is_variant: false,

      active: true,

      position: 0,
    },

    {
      id: SKIN,

      category_id: SIBLING,

      key: "skin_type",

      label: "فقط نوع پوست",

      kind: "text",

      choices: [],

      unit: null,

      required: false,

      filterable: true,

      is_variant: false,

      active: true,

      position: 0,
    },
  ];