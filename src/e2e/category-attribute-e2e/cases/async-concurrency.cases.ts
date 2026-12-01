import { expect, test } from "../support/isolated-category-attribute-fixture";

import {
  ROOT,
  SIBLING,
} from "../support/category-attribute-seed-data";

import {
  countCalls,
  createCategoryDialog,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

export function registerDoubleSubmissionStressTest(): void {
  test(
    "درخواست با تأخیر، اجازه ارسال چندباره Mutation را نمی‌دهد",
    async ({ page, mock }) => {
      await mock.rule({
        method: "POST",
        path: "/api/admin/categories",
        delayMs: 850,
      });

      await open(page);

      const dialog = await createCategoryDialog(
        page,
        "تنها یک بار",
      );

      const submit = dialog.getByRole("button", {
        name: "ایجاد دسته",
      });

      await submit.click({
        clickCount: 3,
        delay: 25,
      });

      await expect(
        dialog.getByRole("button", {
          name: /در حال پردازش/,
        }),
      ).toBeDisabled();

      await expect(dialog).not.toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        countCalls(
          snapshot,
          "POST",
          "/api/admin/categories",
        ),
      ).toBe(1);

      expect(
        snapshot.categories.filter(
          (item) => item.name === "تنها یک بار",
        ),
      ).toHaveLength(1);
    },
  );
}

export function registerStaleCategoryResponseTest(): void {
  test(
    "داده‌های مربوط به دسته قدیمی روی دسته جدید نمایش داده نمی‌شوند",
    async ({ page, mock }) => {
      await open(page);
      await select(page, "مراقبت پوست");

      const before = countCalls(
        await mock.inspect(),
        "GET",
        `/api/admin/categories/${ROOT}/attributes`,
      );

      await mock.rule({
        method: "GET",
        path: `/api/admin/categories/${ROOT}/attributes`,
        delayMs: 800,
      });

      await select(page, "لوازم آرایشی");

      await expect
        .poll(async () => {
          const snapshot = await mock.inspect();

          return countCalls(
            snapshot,
            "GET",
            `/api/admin/categories/${ROOT}/attributes`,
          );
        })
        .toBeGreaterThan(before);

      await select(page, "مراقبت پوست");

      await expect(
        page.getByText("فقط نوع پوست"),
      ).toBeVisible();

      await page.waitForTimeout(1000);

      await expect(
        page.getByText("رنگ مبدأ"),
      ).toHaveCount(0);
    },
  );
}

export function registerRapidCategorySelectionStressTest(): void {
  test(
    "تغییر پیاپی انتخاب دسته‌ها، آخرین وضعیت را نمایش می‌دهد",
    async ({ page, mock }) => {
      test.setTimeout(90_000);

      await open(page);

      await mock.rule({
        method: "GET",
        path: `/api/admin/categories/${ROOT}/attributes`,
        delayMs: 140,
        times: 10,
      });

      await mock.rule({
        method: "GET",
        path: `/api/admin/categories/${SIBLING}/attributes`,
        delayMs: 100,
        times: 10,
      });

      for (let i = 0; i < 10; i += 1) {
        await select(page, "لوازم آرایشی");
        await select(page, "مراقبت پوست");
      }

      await expect(
        page.getByText("فقط نوع پوست"),
      ).toBeVisible();

      await page.waitForTimeout(500);

      await expect(
        page.getByText("رنگ مبدأ"),
      ).toHaveCount(0);

      const snapshot = await mock.inspect();

      expect(
        countCalls(
          snapshot,
          "GET",
          `/api/admin/categories/${SIBLING}/attributes`,
        ),
      ).toBeGreaterThan(0);
    },
  );
}