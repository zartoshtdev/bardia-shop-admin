import { describe, expect, it } from "vitest";

import {
  attributeDefinitionSchema,
  attributeInputSchema,
  attributeListSchema,
} from "./attribute-schema";

const CATEGORY_ID =
  "11111111-1111-4111-8111-111111111111";

const ATTRIBUTE_ID =
  "22222222-2222-4222-8222-222222222222";

describe("attribute schemas", () => {
  const validInput = {
    category_id: CATEGORY_ID,
    key: "skin_type",
    label: "نوع پوست",
    kind: "select" as const,
    choices: ["خشک", "چرب"],
    unit: null,
    required: true,
    filterable: true,
    is_variant: false,
    active: true,
    position: 0,
  };

  it("accepts an empty effective attribute list", () => {
    expect(
      attributeListSchema.parse([]),
    ).toEqual([]);
  });

  it("accepts the documented attribute response", () => {
    const attribute = {
      ...validInput,
      id: ATTRIBUTE_ID,
    };

    expect(
      attributeDefinitionSchema.parse(attribute),
    ).toEqual(attribute);
  });

  it("accepts all five attribute kinds", () => {
    const kinds = [
      "text",
      "number",
      "boolean",
      "select",
      "multiselect",
    ] as const;

    for (const kind of kinds) {
      const result = attributeInputSchema.safeParse({
        ...validInput,
        kind,
        choices:
          kind === "select" ||
          kind === "multiselect"
            ? ["گزینه اول"]
            : [],
      });

      expect(result.success).toBe(true);
    }
  });

  it("requires choices for select and multiselect", () => {
    for (const kind of [
      "select",
      "multiselect",
    ] as const) {
      expect(
        attributeInputSchema.safeParse({
          ...validInput,
          kind,
          choices: [],
        }).success,
      ).toBe(false);
    }
  });

  it("rejects duplicate choices after trimming", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        choices: [
          "چرب",
          " چرب ",
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects empty choices", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        choices: [
          "خشک",
          "   ",
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects multiselect for variant attributes", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        kind: "multiselect",
        is_variant: true,
      }).success,
    ).toBe(false);
  });

  it("allows a single-value select variant attribute", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        kind: "select",
        is_variant: true,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid technical keys", () => {
    for (const key of [
      "",
      "SkinType",
      "1skin",
      "skin-type",
      "skin type",
      "a".repeat(51),
    ]) {
      expect(
        attributeInputSchema.safeParse({
          ...validInput,
          key,
        }).success,
      ).toBe(false);
    }
  });

  it("accepts the maximum key length", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        key: "a".repeat(50),
      }).success,
    ).toBe(true);
  });

  it("requires real boolean values", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        required: "true",
      }).success,
    ).toBe(false);

    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        active: 1,
      }).success,
    ).toBe(false);
  });

  it("accepts a retired attribute definition", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        active: false,
      }).success,
    ).toBe(true);
  });

  it("rejects an empty unit string", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        unit: "",
      }).success,
    ).toBe(false);
  });

  it("accepts null as the absence of a unit", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        unit: null,
      }).success,
    ).toBe(true);
  });

  it("checks the position boundaries", () => {
    for (const position of [
      0,
      10_000,
    ]) {
      expect(
        attributeInputSchema.safeParse({
          ...validInput,
          position,
        }).success,
      ).toBe(true);
    }

    for (const position of [
      -1,
      10_001,
      1.5,
      "10",
    ]) {
      expect(
        attributeInputSchema.safeParse({
          ...validInput,
          position,
        }).success,
      ).toBe(false);
    }
  });

  it("rejects unexpected write fields", () => {
    expect(
      attributeInputSchema.safeParse({
        ...validInput,
        description: "فیلد اضافی",
      }).success,
    ).toBe(false);
  });
});