import {
  test,
  expect,
  ID,
  uiCalls,
} from "../../products-fixture";

import {
  editForm,
  formAlert,
} from "../support/product-form-helpers";

export function registerProductEditConflictTests(): void {
/* ==================== 04. EDIT PRODUCT ==================== */

test(
  "ویرایش نسخه واقعی و شناسه تنوع قبلی را حفظ می‌کند",
  async ({ page, mock }) => {
    await editForm(page);

    await page
      .locator("#product-name")
      .fill("کرم ویرایش شده");

    await page
      .locator(
        `#price-${ID.creamVariant}`,
      )
      .fill("260000");

    await page
      .getByRole("button", {
        name: "ذخیره تغییرات",
      })
      .click();

    await expect(
      page.getByText(
        "تغییرات محصول با موفقیت ذخیره شدند.",
      ),
    ).toBeVisible();

    const snapshot =
      await mock.inspect();

    const puts = uiCalls(
      snapshot,
      "PUT",
      `/api/admin/products/${ID.cream}`,
    );

    expect(puts).toHaveLength(1);

    expect(
      puts[0].body,
    ).toMatchObject({
      version: 1,

      variants: [
        {
          id: ID.creamVariant,

          price_toman: "260000",
        },
      ],
    });

    expect(
      snapshot.products.find(
        (product) =>
          product.id === ID.cream,
      )?.version,
    ).toBe(2);
  },
);

/* ==================== 05. STALE VERSION ==================== */

test(
  "STALE_VERSION: فرم حفظ و تکرار PUT ممنوع",
  async ({ page, mock }) => {
    await mock.rule({
      method: "PUT",

      path:
        `/api/admin/products/${ID.cream}`,

      status: 409,

      body: {
        code: "STALE_VERSION",

        message:
          "Reload product before editing",
      },
    });

    await editForm(page);

    await page
      .locator("#product-name")
      .fill("نام ذخیره نشده");

    await page
      .getByRole("button", {
        name: "ذخیره تغییرات",
      })
      .click();

    await expect(
      page.getByRole("heading", {
        name: "تعارض نسخه محصول",
      }),
    ).toBeVisible();

    await expect(
      page.locator("#product-name"),
    ).toHaveValue(
      "نام ذخیره نشده",
    );

    await expect(
      page.getByRole("button", {
        name: "ذخیره تغییرات",
      }),
    ).toBeDisabled();

    const snapshot =
      await mock.inspect();

    expect(
      uiCalls(
        snapshot,
        "PUT",
        `/api/admin/products/${ID.cream}`,
      ),
    ).toHaveLength(1);
  },
);

/* ==================== 06. UNCERTAIN SERVER RESULT ==================== */

test(
  "خطای نامعلوم 503 موجب قفل ذخیره می‌شود",
  async ({ page, mock }) => {
    await mock.rule({
      method: "PUT",

      path:
        `/api/admin/products/${ID.cream}`,

      status: 503,

      body: {
        code: "UNAVAILABLE",

        message:
          "Simulated outage",
      },
    });

    await editForm(page);

    await page
      .locator("#product-name")
      .fill(
        "ممکن است ذخیره شده باشد",
      );

    await page
      .getByRole("button", {
        name: "ذخیره تغییرات",
      })
      .click();

    await expect(
      formAlert(
        page,
        "نتیجه ذخیره مشخص نیست",
      ),
    ).toContainText(
      "نتیجه ذخیره مشخص نیست",
    );

    await expect(
      page.getByRole("button", {
        name: "ذخیره تغییرات",
      }),
    ).toBeDisabled();

    const snapshot =
      await mock.inspect();

    expect(
      uiCalls(
        snapshot,
        "PUT",
        `/api/admin/products/${ID.cream}`,
      ),
    ).toHaveLength(1);
  },
);
}
