export type NamedBrand = {
  id: string;
  name: string;
};

export type CategoryOption = {
  id: string;
  name: string;
  parent_id: string | null;
};

export type LoadingState =
  | "loading"
  | "ready"
  | "error";

export type AttributesState =
  | "idle"
  | "loading"
  | "ready"
  | "error";
