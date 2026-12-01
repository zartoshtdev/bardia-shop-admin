import type {
  AttributeKind,
} from "../../schemas/attribute-schema";

export const INPUT_CLASS =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-60";

export const ATTRIBUTE_KINDS: {
  value: AttributeKind;
  label: string;
}[] = [
  {
    value: "text",
    label: "متنی",
  },
  {
    value: "number",
    label: "عددی",
  },
  {
    value: "boolean",
    label: "بله / خیر",
  },
  {
    value: "select",
    label: "انتخابی",
  },
  {
    value: "multiselect",
    label: "چندانتخابی",
  },
];
