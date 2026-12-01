import type { Product } from "./product-model";
import type { seed } from "./product-seed";

export type Rule = {
  method:
    | "GET"
    | "POST"
    | "PUT"
    | "DELETE";

  path: string;

  times?: number;

  status?: number;

  code?: string;

  message?: string;

  body?: unknown;

  delayMs?: number;

  drop?: boolean;
};

export type Call = {
  method: string;

  path: string;

  body: unknown;
};

export type Snapshot = {
  calls: Call[];

  products: Product[];

  audit: Array<{
    action: string;

    entity: string;

    entity_id: string;
  }>;

  mediaCount: number;
};

export type Mock = {
  reset: (
    overrides?: Partial<
      ReturnType<typeof seed>
    >,
  ) => Promise<void>;

  rule: (
    rule: Rule,
  ) => Promise<void>;

  inspect: () =>
    Promise<Snapshot>;
};
