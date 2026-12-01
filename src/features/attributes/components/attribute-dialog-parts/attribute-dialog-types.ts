import type { Category } from "@/features/categories/schemas/category-schema";

import type {
  AttributeDefinition,
  AttributeInput,
} from "../../schemas/attribute-schema";

import type {
  AttributeFormDraft,
} from "../../shared/lib/attribute-form";

export type AttributeDialogMode =
  | {
      kind: "create";
    }
  | {
      kind: "edit";
      attribute: AttributeDefinition;
    };

export type AttributeDialogProps = {
  mode: AttributeDialogMode;
  selectedCategoryId: string;
  categories: readonly Category[];
  busy: boolean;
  blocked: boolean;
  error: string | null;
  errorField: string | null;
  onClose: () => void;
  onValueChange: () => void;
  onSubmit: (input: AttributeInput) => Promise<void>;
};

export type FieldErrors = Partial<
  Record<keyof AttributeInput, string>
>;

export type FieldErrorReader = (
  field: keyof AttributeInput,
) => string | null;

export type DraftChangeHandler = <
  K extends keyof AttributeFormDraft,
>(
  field: K,
  value: AttributeFormDraft[K],
) => void;
