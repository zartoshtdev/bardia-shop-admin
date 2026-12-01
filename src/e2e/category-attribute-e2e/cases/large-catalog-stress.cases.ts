import { randomUUID } from "node:crypto";

import { expect, test } from "../support/isolated-category-attribute-fixture";

import {
  NOW,
  ROOT,
  originalAttributes,
  originalCategories,
} from "../support/category-attribute-seed-data";

import {
  list,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

import type {
  Attribute,
  Category,
} from "../support/category-attribute-test-types";

export function registerLargeCategorySearchTest(): void {
  test(
    "فهرست بزرگ ۵۰۰ دسته‌ای در جست‌وجو پاسخ صحیح می‌دهد",
    async ({ page, mock }) => {
      test.setTimeout(120_000);

      const many: Category[] = Array.from(
        { length: 500 },
        (_, index) => ({
          id: randomUUID(),
          parent_id: null,
          name: `Stress Category ${String(index).padStart(4, "0")}`,
          position: index,
          created_at: NOW,
        }),
      );

      await mock.reset({
        categories: [
          ...originalCategories(),
          ...many,
        ],
      });

      await open(page);

      const search = page.getByPlaceholder(
        /جست‌وجوی دسته‌بندی/,
      );

      await search.fill("Stress Category 0345");

      await expect(
        list(page).getByRole("button", {
          name: "Stress Category 0345",
          exact: true,
        }),
      ).toBeVisible();

      await expect(
        list(page).getByRole("button", {
          name: "Stress Category 0346",
          exact: true,
        }),
      ).toHaveCount(0);

      await search.clear();

      await expect(
        list(page).getByRole("button", {
          name: "Stress Category 0346",
          exact: true,
        }),
      ).toBeVisible();
    },
  );
}

export function registerDeepCategoryHierarchyTest(): void {
  test(
    "درخت ۱۵ سطحی با جست‌وجوی برگ و ارث‌بری ویژگی قابل استفاده است",
    async ({ page, mock }) => {
      test.setTimeout(120_000);

      const deep: Category[] = [];

      let parent: string | null = null;

      for (let index = 0; index < 15; index += 1) {
        const id = randomUUID();

        deep.push({
          id,
          parent_id: parent,
          name: `Depth ${index}`,
          position: 0,
          created_at: NOW,
        });

        parent = id;
      }

      const inherited: Attribute = {
        ...originalAttributes()[0],
        id: randomUUID(),
        category_id: deep[0].id,
        key: "deep_inherited",
        label: "ویژگی از پانزده سطح بالاتر",
      };

      await mock.reset({
        categories: deep,
        attributes: [
          inherited,
        ],
      });

      await open(page);

      await page
        .getByPlaceholder(/جست‌وجوی دسته‌بندی/)
        .fill("Depth 14");

      await select(page, "Depth 14");

      await expect(
        page.getByText(
          "ویژگی از پانزده سطح بالاتر",
        ),
      ).toBeVisible();
    },
  );
}

export function registerLargeAttributeDatasetTest(): void {
  test(
    "بارگیری و نمایش ۱۲۰ ویژگی بدون مخلوط‌شدن داده‌های دسته دیگر",
    async ({ page, mock }) => {
      test.setTimeout(120_000);

      const many: Attribute[] = Array.from(
        { length: 120 },
        (_, index) => ({
          ...originalAttributes()[0],
          id: randomUUID(),
          category_id: ROOT,
          kind: "text" as const,
          key: `bulk_attr_${index}`,
          label: `Bulk Attribute ${index}`,
          choices: [],
          position: index,
        }),
      );

      await mock.reset({
        attributes: [
          ...many,
          originalAttributes()[1],
        ],
      });

      await open(page);
      await select(page, "لوازم آرایشی");

      await expect(
        page.getByText("Bulk Attribute 119"),
      ).toBeVisible();

      await select(page, "مراقبت پوست");

      await expect(
        page.getByText("فقط نوع پوست"),
      ).toBeVisible();

      await expect(
        page.getByText("Bulk Attribute 119"),
      ).toHaveCount(0);
    },
  );
}