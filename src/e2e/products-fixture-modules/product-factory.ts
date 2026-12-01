import { ID, now } from "./fixture-identifiers";
import type { Product } from "./product-model";

export function product(
  id: string,
  variantId: string,
  name: string,
  sku: string,
  brand: string,
  price: string,
  stock: string,
  status: Product["status"],
): Product {
  return {
    id,
    name,

    search_name:
      name.toLowerCase(),

    description:
      "توضیحات آزمایشی",

    category_id:
      ID.category,

    brand_id:
      brand,

    status,

    attributes: {},

    images:
      id === ID.cream
        ? [ID.media]
        : [],

    created_at:
      now,

    updated_at:
      now,

    version: 1,

    variants: [
      {
        id: variantId,

        product_id: id,

        sku,

        search_sku:
          sku.toLowerCase(),

        options: {
          shade: "روشن",
        },

        price_toman:
          price,

        discount_price_toman:
          null,

        discount_start:
          null,

        discount_end:
          null,

        images: [],

        active: true,

        low_stock_threshold:
          3,

        created_at:
          now,

        physical:
          stock,

        available:
          stock,

        held: "0",

        pending_dispatch:
          "0",
      },
    ],
  };
}
