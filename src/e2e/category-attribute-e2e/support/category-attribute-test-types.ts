export type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  position: number;
  created_at: string;
};

export type Attribute = {
  id: string;
  category_id: string;
  key: string;
  label: string;

  kind:
    | "text"
    | "number"
    | "boolean"
    | "select"
    | "multiselect";

  choices: string[];

  unit: string | null;

  required: boolean;
  filterable: boolean;
  is_variant: boolean;
  active: boolean;

  position: number;
};

export type AuditEvent = {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entity_id: string;
  before_value: unknown;
  after_value: unknown;
  reason: string | null;
  created_at: string;
};

export type Seed = {
  categories: Category[];
  attributes: Attribute[];
  audit: AuditEvent[];
  authorized: boolean;
};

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

  field?: string;

  delayMs?: number;

  drop?: boolean;

  body?: unknown;
};

export type Call = {
  method: string;

  path: string;

  body:
    | Record<string, unknown>
    | null;
};

export type Snapshot = {
  categories: Category[];

  attributes: Attribute[];

  audit: AuditEvent[];

  calls: Call[];
};

export type Mock = {
  reset: (
    seed?: Partial<Seed>,
  ) => Promise<void>;

  rule: (
    rule: Rule,
  ) => Promise<void>;

  inspect: () => Promise<Snapshot>;
};