export type Product = {
  id: string;

  name: string;

  search_name: string;

  description: string;

  category_id: string;

  brand_id:
    | string
    | null;

  status:
    | "draft"
    | "published"
    | "archived";

  attributes: Record<
    string,
    | string
    | number
    | boolean
    | string[]
  >;

  images: string[];

  created_at: string;

  updated_at: string;

  version: number;

  variants: Array<{
    id: string;

    product_id: string;

    sku: string;

    search_sku: string;

    options: Record<
      string,
      | string
      | number
      | boolean
      | string[]
    >;

    price_toman: string;

    discount_price_toman:
      | string
      | null;

    discount_start:
      | string
      | null;

    discount_end:
      | string
      | null;

    images: string[];

    active: boolean;

    low_stock_threshold:
      | number
      | null;

    created_at: string;

    physical: string;

    available: string;

    held: string;

    pending_dispatch: string;
  }>;
};
