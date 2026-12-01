import { randomUUID } from "node:crypto";

import {
  ID,
  now,
  after,
  dayAfter,
} from "./fixture-identifiers";

import { product } from "./product-factory";

import type { Product } from "./product-model";

export function seedProducts(): Product[] {
  const cream = product(
    ID.cream,
    ID.creamVariant,

    "کرم آزمایشی",

    "CREAM-001",

    ID.brandA,

    "250000",

    "9",

    "published",
  );

  cream.variants[0].discount_price_toman =
    "220000";

  cream.variants[0].discount_start =
    after(-1);

  cream.variants[0].discount_end =
    after(2);

  const sun = product(
    ID.sun,
    ID.sunVariant,

    "ضدآفتاب آزمایشی",

    "SUN-001",

    ID.brandB,

    "400000",

    "0",

    "draft",
  );

  sun.created_at =
    "2026-10-10T10:00:00.000Z";

  return [
    cream,
    sun,
  ];
}

export function seed() {
  return {
    authorized: true,

    categories: [
      {
        id: ID.category,

        parent_id:
          null,

        name:
          "مراقبت پوست",

        position: 0,

        created_at:
          now,
      },
    ],

    brands: [
      {
        id: ID.brandA,

        name:
          "برند الف",

        created_at:
          now,
      },

      {
        id: ID.brandB,

        name:
          "برند ب",

        created_at:
          now,
      },
    ],

    attributes: [
      {
        id:
          "00000000-0000-4000-8000-000000000701",

        category_id:
          ID.category,

        key:
          "shade",

        label:
          "رنگ",

        kind:
          "select",

        choices: [
          "روشن",
          "تیره",
        ],

        unit: null,

        required:
          false,

        filterable:
          true,

        is_variant:
          true,

        active:
          true,

        position: 0,
      },
    ],

    products:
      seedProducts(),

    lots: [
      {
        id: ID.lot,

        variant_id:
          ID.creamVariant,

        batch_code:
          "BATCH-001",

        expires_on:
          dayAfter(15),

        on_hand: 9,

        sellable: true,

        held: 0,

        committed: 0,

        available: 9,

        sku:
          "CREAM-001",

        product_name:
          "کرم آزمایشی",

        created_at:
          now,
      },
    ],

    audit: [
      {
        id:
          randomUUID(),

        actor:
          "e2e-admin",

        action:
          "created",

        entity:
          "product",

        entity_id:
          ID.cream,

        before_value:
          null,

        after_value: {
          name:
            "کرم آزمایشی",
        },

        reason:
          null,

        created_at:
          now,
      },
    ],
  };
}
