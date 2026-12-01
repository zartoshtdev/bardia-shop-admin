import {
  expect,
  type Page,
} from "@playwright/test";

import type {
  Snapshot,
} from "./category-attribute-test-types";

/*
 * ==========================================
 * CATEGORY LIST LOCATOR
 * ==========================================
 */

export const list = (
  page: Page,
) =>
  page.getByRole(
    "list",
    {
      name:
        "فهرست دسته‌بندی‌ها",
    },
  );

/*
 * ==========================================
 * OPEN CATEGORY MANAGEMENT
 * ==========================================
 */

export async function open(
  page: Page,
) {
  await page.goto(
    "/categories",
  );

  await expect(
    page.getByRole(
      "heading",
      {
        name:
          "مدیریت دسته‌بندی‌ها",
      },
    ),
  ).toBeVisible();

  await expect(
    list(page),
  ).toBeVisible();
}

/*
 * ==========================================
 * SELECT CATEGORY
 * ==========================================
 */

export async function select(
  page: Page,
  name: string,
) {
  await list(page)
    .getByRole(
      "button",
      {
        name,
        exact: true,
      },
    )
    .click();

  await expect(
    page.getByRole(
      "heading",
      {
        name:
          "ویژگی‌های دسته‌بندی",
      },
    ),
  ).toBeVisible();
}

/*
 * ==========================================
 * CREATE CATEGORY DIALOG
 * ==========================================
 */

export async function createCategoryDialog(
  page: Page,
  name: string,
) {
  await page
    .getByRole(
      "button",
      {
        name:
          "دسته اصلی جدید",
      },
    )
    .click();

  const dialog =
    page.getByRole(
      "dialog",
    );

  await expect(
    dialog.getByRole(
      "heading",
      {
        name:
          "ایجاد دسته اصلی",
      },
    ),
  ).toBeVisible();

  await dialog
    .locator(
      "#category-name",
    )
    .fill(name);

  return dialog;
}

/*
 * ==========================================
 * CREATE ATTRIBUTE DIALOG
 * ==========================================
 */

export async function createAttributeDialog(
  page: Page,
  key: string,
  label: string,
) {
  await page
    .getByRole(
      "button",
      {
        name:
          "تعریف ویژگی",
      },
    )
    .click();

  const dialog =
    page.getByRole(
      "dialog",
    );

  await expect(
    dialog.getByRole(
      "heading",
      {
        name:
          "تعریف ویژگی جدید",
      },
    ),
  ).toBeVisible();

  await dialog
    .locator(
      "#attribute-key",
    )
    .fill(key);

  await dialog
    .locator(
      "#attribute-label",
    )
    .fill(label);

  return dialog;
}

/*
 * ==========================================
 * APPROVE ATTRIBUTE IMPACT
 * ==========================================
 */

export async function approveAttribute(
  dialog: ReturnType<
    Page["getByRole"]
  >,
) {
  await dialog
    .getByRole(
      "checkbox",
      {
        name:
          /اثر احتمالی این عملیات بر دسته‌های زیرمجموعه و محصولات/,
      },
    )
    .check();
}

/*
 * ==========================================
 * COUNT MOCK API CALLS
 * ==========================================
 */

export function countCalls(
  snapshot: Snapshot,
  method: string,
  path: string,
) {
  return snapshot.calls.filter(
    (call) =>
      call.method === method &&
      call.path === path,
  ).length;
}