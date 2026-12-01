import { describe, expect, it } from "vitest";

import {
  categoryDeleteInputSchema,
  categoryInputSchema,
  categoryListSchema,
} from "./category-schema";

const ROOT_ID =
  "11111111-1111-4111-8111-111111111111";

describe("category schemas", () => {
  const validInput = {
    name: "مراقبت پوست",
    parent_id: null,
    position: 0,
  };

  it("accepts the direct empty array response", () => {
    expect(categoryListSchema.parse([])).toEqual([]);
  });

  it("accepts a category response without invented fields", () => {
    const category = {
      id: ROOT_ID,
      parent_id: null,
      name: "مراقبت پوست",
      position: 0,
      created_at: "2026-10-01T10:00:00.000Z",
    };

    expect(
      categoryListSchema.parse([category]),
    ).toEqual([category]);
  });

  it("rejects a wrapped category list", () => {
    expect(
      categoryListSchema.safeParse({
        items: [],
        total: 0,
      }).success,
    ).toBe(false);
  });

  it("accepts a root category with a real null parent", () => {
    expect(
      categoryInputSchema.parse(validInput),
    ).toEqual(validInput);
  });

  it("accepts a valid child category", () => {
    expect(
      categoryInputSchema.safeParse({
        ...validInput,
        parent_id: ROOT_ID,
      }).success,
    ).toBe(true);
  });

  it("trims the category name", () => {
    expect(
      categoryInputSchema.parse({
        ...validInput,
        name: "  مراقبت پوست  ",
      }).name,
    ).toBe("مراقبت پوست");
  });

  it("accepts the name length boundaries", () => {
    for (const name of [
      "ا",
      "ا".repeat(100),
    ]) {
      expect(
        categoryInputSchema.safeParse({
          ...validInput,
          name,
        }).success,
      ).toBe(true);
    }
  });

  it.each([
    "",
    "   ",
    null,
    123,
    "ا".repeat(101),
  ])("rejects invalid name %s", (name) => {
    expect(
      categoryInputSchema.safeParse({
        ...validInput,
        name,
      }).success,
    ).toBe(false);
  });

  it.each([
    "",
    "null",
    "invalid-uuid",
    123,
    undefined,
  ])("rejects invalid parent %s", (parent_id) => {
    expect(
      categoryInputSchema.safeParse({
        ...validInput,
        parent_id,
      }).success,
    ).toBe(false);
  });

  it.each([
    0,
    10_000,
  ])("accepts valid position %s", (position) => {
    expect(
      categoryInputSchema.safeParse({
        ...validInput,
        position,
      }).success,
    ).toBe(true);
  });

  it.each([
    -1,
    10_001,
    1.5,
    "10",
    null,
    undefined,
  ])("rejects invalid position %s", (position) => {
    expect(
      categoryInputSchema.safeParse({
        ...validInput,
        position,
      }).success,
    ).toBe(false);
  });

  it("requires all three write fields", () => {
    expect(
      categoryInputSchema.safeParse({
        name: "مراقبت پوست",
      }).success,
    ).toBe(false);
  });

  it("rejects extra write fields", () => {
    expect(
      categoryInputSchema.safeParse({
        ...validInput,
        slug: "skin-care",
      }).success,
    ).toBe(false);
  });

  it("requires a meaningful deletion reason", () => {
    expect(
      categoryDeleteInputSchema.safeParse({
        reason: "    ",
      }).success,
    ).toBe(false);

    expect(
      categoryDeleteInputSchema.parse({
        reason: "  ایجاد اشتباه  ",
      }),
    ).toEqual({
      reason: "ایجاد اشتباه",
    });
  });

  it("checks deletion reason length boundaries", () => {
    expect(
      categoryDeleteInputSchema.safeParse({
        reason: "ا".repeat(1000),
      }).success,
    ).toBe(true);

    expect(
      categoryDeleteInputSchema.safeParse({
        reason: "ا".repeat(1001),
      }).success,
    ).toBe(false);
  });
});