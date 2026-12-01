import {
  describe,
  expect,
  it,
} from "vitest";

import {
  brandDeleteInputSchema,
  brandIdSchema,
  brandListSchema,
  brandNameInputSchema,
} from "./brand-schema";

describe("brand schemas", () => {
  it("accepts an empty brand list", () => {
    expect(
      brandListSchema.parse([]),
    ).toEqual([]);
  });

  it("accepts the direct brand array response", () => {
    const brands = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "برند نمونه",
        created_at: "2026-10-01T08:00:00.000Z",
      },
    ];

    expect(
      brandListSchema.parse(brands),
    ).toEqual(brands);
  });

  it("rejects a wrapped brand list", () => {
    expect(
      brandListSchema.safeParse({
        items: [],
        total: 0,
      }).success,
    ).toBe(false);
  });

  it("trims brand names", () => {
    expect(
      brandNameInputSchema.parse({
        name: "  برند نمونه  ",
      }),
    ).toEqual({
      name: "برند نمونه",
    });
  });

  it("accepts names with lengths 1 and 100", () => {
    expect(
      brandNameInputSchema.safeParse({
        name: "ا",
      }).success,
    ).toBe(true);

    expect(
      brandNameInputSchema.safeParse({
        name: "ا".repeat(100),
      }).success,
    ).toBe(true);
  });

  it.each([
    "",
    "   ",
    null,
    123,
    "ا".repeat(101),
  ])("rejects invalid brand name: %s", (name) => {
    expect(
      brandNameInputSchema.safeParse({
        name,
      }).success,
    ).toBe(false);
  });

  it("rejects extra fields", () => {
    expect(
      brandNameInputSchema.safeParse({
        name: "برند نمونه",
        logo: "image.png",
      }).success,
    ).toBe(false);
  });

  it("requires a valid UUID", () => {
    expect(
      brandIdSchema.safeParse("invalid-id").success,
    ).toBe(false);
  });

  it("requires a non-empty delete reason", () => {
    expect(
      brandDeleteInputSchema.safeParse({
        reason: "   ",
      }).success,
    ).toBe(false);
  });

  it("accepts a delete reason of 1000 characters", () => {
    expect(
      brandDeleteInputSchema.safeParse({
        reason: "ا".repeat(1000),
      }).success,
    ).toBe(true);
  });

  it("rejects a delete reason longer than 1000 characters", () => {
    expect(
      brandDeleteInputSchema.safeParse({
        reason: "ا".repeat(1001),
      }).success,
    ).toBe(false);
  });

  it("rejects extra delete fields", () => {
    expect(
      brandDeleteInputSchema.safeParse({
        reason: "ثبت اشتباه",
        force: true,
      }).success,
    ).toBe(false);
  });
});