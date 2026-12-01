import { expect, test } from "../support/isolated-category-attribute-fixture";

import {
  NOW,
  ROOT,
} from "../support/category-attribute-seed-data";

import {
  list,
  open,
} from "../support/category-attribute-ui-helpers";

export function registerCategoryXssProtectionTest(): void {
  test(
    "نمایش متنی داده خصمانه بدون اجرای HTML یا اسکریپت",
    async ({ page, mock }) => {
      const injection =
        '<img src=x onerror="window.__e2eXss=true">';

      await mock.reset({
        categories: [
          {
            id: ROOT,
            parent_id: null,
            name: injection,
            position: 0,
            created_at: NOW,
          },
        ],
        attributes: [],
      });

      await open(page);

      await expect(
        list(page).getByRole("button", {
          name: injection,
          exact: true,
        }),
      ).toBeVisible();

      expect(
        await page.evaluate(
          () =>
            (
              window as Window & {
                __e2eXss?: boolean;
              }
            ).__e2eXss,
        ),
      ).toBeUndefined();
    },
  );
}