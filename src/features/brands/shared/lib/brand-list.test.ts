import { describe, expect, it } from "vitest";

import type { Brand } from "../../schemas/brand-schema";

import {
  paginateBrands,
  searchBrands,
} from "./brand-list";

function makeBrand(id: number, name: string): Brand {
  return {
    id: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
    name,
    created_at: "2026-10-01T08:00:00.000Z",
  };
}

describe("brand list utilities", () => {
  const brands = [
    makeBrand(1, "لورآل"),
    makeBrand(2, "ميبلين"),
    makeBrand(3, "دیور"),
    makeBrand(4, "ایزادورا"),
  ];

  describe("searchBrands", () => {
    it("returns the original list when search is empty", () => {
      expect(searchBrands(brands, "")).toBe(brands);
    });

    it("ignores surrounding search whitespace", () => {
      const result = searchBrands(brands, "  دیور  ");

      expect(result.map((brand) => brand.name)).toEqual([
        "دیور",
      ]);
    });

    it("supports partial brand-name searches", () => {
      const result = searchBrands(brands, "لور");

      expect(result.map((brand) => brand.name)).toEqual([
        "لورآل",
      ]);
    });

    it("normalizes Arabic and Persian letter variants", () => {
      const result = searchBrands(brands, "میبلین");

      expect(result.map((brand) => brand.name)).toEqual([
        "ميبلين",
      ]);
    });

   it("preserves the backend order", () => {
  const result = searchBrands(brands, "و");

  expect(
    result.map((brand) => brand.name),
  ).toEqual([
    "لورآل",
    "دیور",
    "ایزادورا",
  ]);
});

    it("returns an empty list when nothing matches", () => {
      expect(searchBrands(brands, "برند ناموجود")).toEqual(
        [],
      );
    });

    it("does not mutate the source data", () => {
      const before = brands.map((brand) => brand.name);

      searchBrands(brands, "دیور");

      expect(brands.map((brand) => brand.name)).toEqual(
        before,
      );
    });
  });

  describe("paginateBrands", () => {
    const manyBrands = Array.from(
      { length: 23 },
      (_, index) => makeBrand(index + 1, `برند ${index + 1}`),
    );

    it("returns the first ten items", () => {
      const result = paginateBrands(manyBrands, 1);

      expect(result.items).toEqual(manyBrands.slice(0, 10));
      expect(result.page).toBe(1);
      expect(result.totalPages).toBe(3);
      expect(result.total).toBe(23);
      expect(result.start).toBe(1);
      expect(result.end).toBe(10);
    });

    it("returns the correct second page", () => {
      const result = paginateBrands(manyBrands, 2);

      expect(result.items).toEqual(manyBrands.slice(10, 20));
      expect(result.start).toBe(11);
      expect(result.end).toBe(20);
    });

    it("returns remaining items on the last page", () => {
      const result = paginateBrands(manyBrands, 3);

      expect(result.items).toEqual(manyBrands.slice(20));
      expect(result.items).toHaveLength(3);
      expect(result.end).toBe(23);
    });

    it("clamps pages beyond the available range", () => {
      expect(paginateBrands(manyBrands, 99).page).toBe(3);

      expect(paginateBrands(manyBrands, -10).page).toBe(1);
    });

    it("handles non-finite page numbers", () => {
      expect(
        paginateBrands(manyBrands, Number.NaN).page,
      ).toBe(1);

      expect(
        paginateBrands(manyBrands, Number.POSITIVE_INFINITY)
          .page,
      ).toBe(1);
    });

    it("handles an empty list safely", () => {
      const result = paginateBrands([], 1);

      expect(result).toMatchObject({
        items: [],
        page: 1,
        totalPages: 1,
        total: 0,
        start: 0,
        end: 0,
      });
    });

    it("does not mutate the original list", () => {
      const originalIds = manyBrands.map((brand) => brand.id);

      paginateBrands(manyBrands, 2);

      expect(
        manyBrands.map((brand) => brand.id),
      ).toEqual(originalIds);
    });
  });
});