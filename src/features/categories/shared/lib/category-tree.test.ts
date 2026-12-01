import { describe, expect, it } from "vitest";

import type { Category } from "../../schemas/category-schema";

import {
  buildCategoryTree,
  flattenCategoryTree,
  isEligibleCategoryParent,
  searchCategoryTree,
} from "./category-tree";

function id(value: number): string {
  return `00000000-0000-4000-8000-${String(value).padStart(12, "0")}`;
}

function makeCategory(
  value: number,
  parentValue: number | null,
  name: string,
): Category {
  return {
    id: id(value),
    parent_id:
      parentValue === null
        ? null
        : id(parentValue),
    name,
    position: 0,
    created_at: "2026-10-01T10:00:00.000Z",
  };
}

describe("category tree", () => {
  /*
   * Deliberately unordered:
   * grandchild -> child -> sibling -> root
   */
  const categories = [
    makeCategory(3, 2, "ماسک"),
    makeCategory(2, 1, "ميكاپ"),
    makeCategory(5, 1, "شامپو"),
    makeCategory(1, null, "زیبایی"),
    makeCategory(4, null, "مو"),
  ];

  it("builds the correct tree when children arrive before parents", () => {
    const roots = buildCategoryTree(categories);

    expect(
      roots.map((node) => node.category.id),
    ).toEqual([
      id(1),
      id(4),
    ]);

    expect(
      roots[0].children.map(
        (node) => node.category.id,
      ),
    ).toEqual([
      id(2),
      id(5),
    ]);

    expect(
      roots[0].children[0].children[0].category.id,
    ).toBe(id(3));
  });

  it("preserves the relative sibling order from the backend", () => {
    const roots = buildCategoryTree(categories);

    expect(
      roots[0].children.map(
        (node) => node.category.name,
      ),
    ).toEqual([
      "ميكاپ",
      "شامپو",
    ]);
  });

  it("supports the same name in different branches", () => {
    const input = [
      makeCategory(1, null, "پوست"),
      makeCategory(2, null, "مو"),
      makeCategory(3, 1, "ویژه"),
      makeCategory(4, 2, "ویژه"),
    ];

    const roots = buildCategoryTree(input);

    expect(
      roots[0].children[0].category.name,
    ).toBe("ویژه");

    expect(
      roots[1].children[0].category.name,
    ).toBe("ویژه");
  });

  it("rejects a missing parent instead of hiding the category", () => {
    expect(() =>
      buildCategoryTree([
        makeCategory(2, 99, "زیرشاخه"),
      ]),
    ).toThrow(/parent not found/i);
  });

  it("rejects duplicate IDs", () => {
    expect(() =>
      buildCategoryTree([
        makeCategory(1, null, "اول"),
        makeCategory(1, null, "دوم"),
      ]),
    ).toThrow(/duplicate category/i);
  });

  it("rejects self-parenting", () => {
    expect(() =>
      buildCategoryTree([
        makeCategory(1, 1, "نامعتبر"),
      ]),
    ).toThrow(/cycle/i);
  });

  it("rejects a multi-category cycle", () => {
    expect(() =>
      buildCategoryTree([
        makeCategory(1, 2, "اول"),
        makeCategory(2, 3, "دوم"),
        makeCategory(3, 1, "سوم"),
      ]),
    ).toThrow(/cycle/i);
  });

  it("flattens expanded branches in hierarchical order", () => {
    const roots = buildCategoryTree(categories);

    const rows = flattenCategoryTree(
      roots,
      new Set([
        id(1),
        id(2),
      ]),
    );

    expect(
      rows.map((row) => [
        row.category.id,
        row.depth,
      ]),
    ).toEqual([
      [id(1), 0],
      [id(2), 1],
      [id(3), 2],
      [id(5), 1],
      [id(4), 0],
    ]);
  });

  it("does not reveal children of collapsed nodes", () => {
    const roots = buildCategoryTree(categories);

    const rows = flattenCategoryTree(
      roots,
      new Set(),
    );

    expect(
      rows.map((row) => row.category.id),
    ).toEqual([
      id(1),
      id(4),
    ]);
  });

  it("preserves ancestors during local search", () => {
    const search = searchCategoryTree(
      categories,
      "ماسک",
    );

    expect(
      search.matchedIds.has(id(3)),
    ).toBe(true);

    expect(
      search.visibleIds?.has(id(2)),
    ).toBe(true);

    expect(
      search.visibleIds?.has(id(1)),
    ).toBe(true);

    expect(
      search.expandedIds.has(id(1)),
    ).toBe(true);

    expect(
      search.expandedIds.has(id(2)),
    ).toBe(true);

    const rows = flattenCategoryTree(
      buildCategoryTree(categories),
      search.expandedIds,
      search.visibleIds,
    );

    expect(
      rows.map((row) => row.category.id),
    ).toEqual([
      id(1),
      id(2),
      id(3),
    ]);
  });

  it("normalizes Arabic and Persian letters only for searching", () => {
    const search = searchCategoryTree(
      categories,
      "میکاپ",
    );

    expect(
      search.matchedIds.has(id(2)),
    ).toBe(true);

    expect(categories[1].name).toBe("ميكاپ");
  });

  it("rejects moving a category below itself or a descendant", () => {
    expect(
      isEligibleCategoryParent(
        categories,
        id(1),
        id(1),
      ),
    ).toBe(false);

    expect(
      isEligibleCategoryParent(
        categories,
        id(1),
        id(3),
      ),
    ).toBe(false);

    expect(
      isEligibleCategoryParent(
        categories,
        id(2),
        id(3),
      ),
    ).toBe(false);
  });

  it("allows a structurally valid move to another branch", () => {
    expect(
      isEligibleCategoryParent(
        categories,
        id(3),
        id(4),
      ),
    ).toBe(true);

    expect(
      isEligibleCategoryParent(
        categories,
        id(3),
        null,
      ),
    ).toBe(true);
  });

  it("rejects a nonexistent proposed parent", () => {
    expect(
      isEligibleCategoryParent(
        categories,
        id(3),
        id(99),
      ),
    ).toBe(false);
  });

  it("supports deep trees without recursive traversal", () => {
    const deepCategories = Array.from(
      { length: 1500 },
      (_, index) =>
        makeCategory(
          index + 1,
          index === 0 ? null : index,
          `دسته ${index + 1}`,
        ),
    ).reverse();

    const roots = buildCategoryTree(
      deepCategories,
    );

    const expandedIds = new Set(
      deepCategories.map(
        (category) => category.id,
      ),
    );

    const rows = flattenCategoryTree(
      roots,
      expandedIds,
    );

    expect(rows).toHaveLength(1500);

    expect(rows[0].depth).toBe(0);

    expect(rows[1499].depth).toBe(1499);
  });
});