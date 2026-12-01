import { expect, test } from "../support/isolated-category-attribute-fixture";

import { COLOR } from "../support/category-attribute-seed-data";

import {
  approveAttribute,
  countCalls,
  createAttributeDialog,
  open,
  select,
} from "../support/category-attribute-ui-helpers";

export function registerInheritedAttributeTest(): void {
  test(
    "ویژگی ارث‌رسیده زیرمجموعه نمایش داده می‌شود",
    async ({ page, mock }) => {
      const fixture = await mock.inspect();

      expect(
        fixture.attributes.some(
          (attribute) => attribute.id === COLOR,
        ),
      ).toBe(true);

      await open(page);
      await select(page, "آرایش صورت");

      await expect(
        page.getByText("ویژگی‌های ارث‌رسیده"),
      ).toBeVisible();

      await expect(
        page.getByText("رنگ مبدأ"),
      ).toBeVisible();
    },
  );
}

export function registerRetireAttributeTest(): void {
  test(
    "بازنشسته‌کردن ویژگی، آن را از ذخیره حذف نمی‌کند",
    async ({ page, mock }) => {
      await open(page);
      await select(page, "لوازم آرایشی");

      await page
        .getByRole("button", {
          name: "ویرایش / بازنشسته‌کردن",
        })
        .first()
        .click();

      const dialog = page.getByRole("dialog");

      await expect(
        dialog.getByRole("heading", {
          name: "ویرایش تعریف ویژگی",
        }),
      ).toBeVisible();

      const activeCheckbox = dialog.getByRole(
        "checkbox",
        {
          name: /^فعال(?:\s|$)/,
        },
      );

      await expect(activeCheckbox).toBeChecked();

      await activeCheckbox.uncheck();

      await expect(
        activeCheckbox,
      ).not.toBeChecked();

      await approveAttribute(dialog);

      await dialog
        .getByRole("button", {
          name: "ذخیره تغییرات",
        })
        .click();

      await expect(dialog).not.toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        snapshot.attributes.find(
          (item) => item.id === COLOR,
        )?.active,
      ).toBe(false);

      expect(
        countCalls(
          snapshot,
          "PUT",
          `/api/admin/attributes/${COLOR}`,
        ),
      ).toBe(1);
    },
  );
}

export function registerAttributeDuplicateConflictTest(): void {
  test(
    "تعارض تعریف ویژگی با خطای DUPLICATE بدون از دست رفتن فرم",
    async ({ page, mock }) => {
      await mock.rule({
        method: "POST",
        path: "/api/admin/attributes",
        status: 409,
        code: "DUPLICATE",
        message: "Inherited key conflict",
      });

      await open(page);
      await select(page, "لوازم آرایشی");

      const dialog = await createAttributeDialog(
        page,
        "new_unique_key",
        "ویژگی با تعارض",
      );

      await approveAttribute(dialog);

      const responsePromise = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname ===
            "/api/admin/attributes" &&
          response.request().method() === "POST",
      );

      await dialog
        .getByRole("button", {
          name: "ایجاد ویژگی",
        })
        .click();

      const response = await responsePromise;

      expect(response.status()).toBe(409);

      await expect(dialog).toBeVisible();

      await expect(
        dialog.getByText(
          "مقدار واردشده تکراری است.",
        ),
      ).toBeVisible();

      const snapshot = await mock.inspect();

      expect(
        snapshot.attributes.some(
          (item) => item.key === "new_unique_key",
        ),
      ).toBe(false);

      expect(
        countCalls(
          snapshot,
          "POST",
          "/api/admin/attributes",
        ),
      ).toBe(1);
    },
  );
}