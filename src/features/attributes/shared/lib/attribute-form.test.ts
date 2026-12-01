import {
  describe,
  expect,
  it,
} from "vitest";

import type { Category } from "@/features/categories/schemas/category-schema";

import {
  attributeInputSchema,
  type AttributeDefinition,
} from "../../schemas/attribute-schema";

import {
  countAffectedCategories,
  createAttributeFormDraft,
  isAttributeUnchanged,
  parseAttributePosition,
  toAttributeInput,
} from "./attribute-form";

const ROOT_ID =
  "11111111-1111-4111-8111-111111111111";

const CHILD_ID =
  "22222222-2222-4222-8222-222222222222";

const GRANDCHILD_ID =
  "33333333-3333-4333-8333-333333333333";

const OTHER_ROOT_ID =
  "44444444-4444-4444-8444-444444444444";

const ATTRIBUTE_ID =
  "55555555-5555-4555-8555-555555555555";

const original: AttributeDefinition = {
  id: ATTRIBUTE_ID,
  category_id: ROOT_ID,
  key: "skin_type",
  label: "نوع پوست",
  kind: "select",
  choices: ["خشک", "چرب"],
  unit: null,
  required: true,
  filterable: true,
  is_variant: false,
  active: true,
  position: 0,
};

const categories: Category[] = [
  {
    id: GRANDCHILD_ID,
    parent_id: CHILD_ID,
    name: "ضدآفتاب صورت",
    position: 0,
    created_at: "2026-10-01T10:00:00.000Z",
  },
  {
    id: CHILD_ID,
    parent_id: ROOT_ID,
    name: "ضدآفتاب",
    position: 0,
    created_at: "2026-10-01T10:00:00.000Z",
  },
  {
    id: ROOT_ID,
    parent_id: null,
    name: "مراقبت پوست",
    position: 0,
    created_at: "2026-10-01T10:00:00.000Z",
  },
  {
    id: OTHER_ROOT_ID,
    parent_id: null,
    name: "مو",
    position: 0,
    created_at: "2026-10-01T10:00:00.000Z",
  },
];

describe("attribute form behavior", () => {
  it("initializes edit fields from the original definition", () => {
    const draft =
      createAttributeFormDraft(original);

    expect(draft.key).toBe("skin_type");

    expect(draft.choices).toEqual([
      "خشک",
      "چرب",
    ]);

    expect(draft.active).toBe(true);
  });

  it("does not share a mutable choices array with the original definition", () => {
    const draft =
      createAttributeFormDraft(original);

    draft.choices.push("مختلط");

    expect(original.choices).toEqual([
      "خشک",
      "چرب",
    ]);
  });

  it("preserves the real source category when editing an inherited attribute", () => {
    const draft =
      createAttributeFormDraft(original);

    draft.label = "نوع پوست صورت";

    const payload = toAttributeInput(
      GRANDCHILD_ID,
      original,
      draft,
    );

    expect(payload.category_id).toBe(ROOT_ID);

    expect(payload.label).toBe(
      "نوع پوست صورت",
    );
  });

  it("preserves the immutable technical key during an edit", () => {
    const draft =
      createAttributeFormDraft(original);

    draft.key = "another_key";

    const payload = toAttributeInput(
      CHILD_ID,
      original,
      draft,
    );

    expect(payload.key).toBe("skin_type");
  });

  it("uses the selected category for a new attribute", () => {
    const draft =
      createAttributeFormDraft();

    draft.key = "volume";
    draft.label = "حجم";
    draft.kind = "number";
    draft.unit = "میلی‌لیتر";

    const payload = toAttributeInput(
      CHILD_ID,
      null,
      draft,
    );

    expect(payload.category_id).toBe(CHILD_ID);

    expect(payload.key).toBe("volume");

    expect(payload.unit).toBe("میلی‌لیتر");
  });

  it("sends null instead of an empty unit", () => {
    const draft =
      createAttributeFormDraft();

    draft.key = "volume";
    draft.label = "حجم";
    draft.unit = "   ";

    const payload = toAttributeInput(
      CHILD_ID,
      null,
      draft,
    );

    expect(payload.unit).toBeNull();
  });

  it("clears choices for non-selection kinds", () => {
    const draft =
      createAttributeFormDraft(original);

    draft.kind = "number";

    const payload = toAttributeInput(
      CHILD_ID,
      original,
      draft,
    );

    expect(payload.choices).toEqual([]);
  });

  it("keeps selection choices in their original order", () => {
    const draft =
      createAttributeFormDraft(original);

    const payload = toAttributeInput(
      CHILD_ID,
      original,
      draft,
    );

    expect(payload.choices).toEqual([
      "خشک",
      "چرب",
    ]);
  });

  it("normalizes Persian and Arabic digits for position", () => {
    expect(
      parseAttributePosition("۱۲"),
    ).toBe(12);

    expect(
      parseAttributePosition("٣٤"),
    ).toBe(34);

    expect(
      parseAttributePosition(" ۰ "),
    ).toBe(0);
  });

  it("rejects invalid position text rather than silently coercing it", () => {
    for (const value of [
      "",
      " ",
      "-1",
      "1.5",
      "abc",
    ]) {
      expect(
        Number.isNaN(
          parseAttributePosition(value),
        ),
      ).toBe(true);
    }
  });

  it("accepts a canonical unchanged edit", () => {
    const draft =
      createAttributeFormDraft(original);

    const payload = toAttributeInput(
      CHILD_ID,
      original,
      draft,
    );

    expect(
      isAttributeUnchanged(
        original,
        payload,
      ),
    ).toBe(true);
  });

  it("detects an actual choices change", () => {
    const draft =
      createAttributeFormDraft(original);

    draft.choices = ["خشک", "مختلط"];

    const payload = toAttributeInput(
      CHILD_ID,
      original,
      draft,
    );

    expect(
      isAttributeUnchanged(
        original,
        payload,
      ),
    ).toBe(false);
  });

  it("detects retirement as a real change", () => {
    const draft =
      createAttributeFormDraft(original);

    draft.active = false;

    const payload = toAttributeInput(
      CHILD_ID,
      original,
      draft,
    );

    expect(payload.active).toBe(false);

    expect(
      isAttributeUnchanged(
        original,
        payload,
      ),
    ).toBe(false);
  });

  it("rejects invalid multiselect variants through the real schema", () => {
    const draft =
      createAttributeFormDraft();

    draft.key = "color";
    draft.label = "رنگ";
    draft.kind = "multiselect";
    draft.choices = ["قرمز"];
    draft.is_variant = true;

    const payload = toAttributeInput(
      CHILD_ID,
      null,
      draft,
    );

    expect(
      attributeInputSchema.safeParse(
        payload,
      ).success,
    ).toBe(false);
  });

  it("counts the source and all descendants, regardless of response order", () => {
    expect(
      countAffectedCategories(
        ROOT_ID,
        categories,
      ),
    ).toBe(3);

    expect(
      countAffectedCategories(
        CHILD_ID,
        categories,
      ),
    ).toBe(2);

    expect(
      countAffectedCategories(
        GRANDCHILD_ID,
        categories,
      ),
    ).toBe(1);
  });

  it("does not include unrelated branches in the impact count", () => {
    expect(
      countAffectedCategories(
        OTHER_ROOT_ID,
        categories,
      ),
    ).toBe(1);
  });

  it("does not invent an impact count for a nonexistent source", () => {
    expect(
      countAffectedCategories(
        ATTRIBUTE_ID,
        categories,
      ),
    ).toBe(0);
  });
});