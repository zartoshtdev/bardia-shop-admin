import {
  test,
  expect,
  ID,
  uiCalls,
} from "../../products-fixture";

import {
  editForm,
} from "../support/product-form-helpers";

export function registerProductArchiveDeleteTests(): void {
/* ==================== 07. ARCHIVE PRODUCT ==================== */

test(
  "حذف محصول دارای سری، آرشیو را نمایش می‌دهد",
  async ({ page, mock }) => {
    await editForm(page);

    await page
      .getByRole("button", {
        name: "حذف یا آرشیو محصول",
      })
      .click();

    const dialog = page.getByRole(
      "dialog",
      {
        name: "تأیید حذف یا آرشیو",
      },
    );

    const confirm = dialog.getByRole(
      "button",
      {
        name: "تأیید حذف یا آرشیو",
      },
    );

    const checkbox = dialog.locator(
      "#delete-product-confirm",
    );

    const reason = dialog.locator(
      "#delete-product-reason",
    );

    await expect(
      dialog,
    ).toContainText(
      "کرم آزمایشی",
    );

    /*
     * The old name-typing field must not return.
     */
    await expect(
      dialog.locator(
        "#delete-product-name",
      ),
    ).toHaveCount(0);

    await expect(
      checkbox,
    ).not.toBeChecked();

    await expect(
      confirm,
    ).toBeDisabled();

    /*
     * Checkbox alone is insufficient.
     * A reason is still mandatory.
     */
    await checkbox.check();

    await expect(
      confirm,
    ).toBeDisabled();

    await reason.fill(
      "تست آرشیو",
    );

    await expect(
      confirm,
    ).toBeEnabled();

    /*
     * Removing confirmation must disable deletion.
     */
    await checkbox.uncheck();

    await expect(
      confirm,
    ).toBeDisabled();

    const before =
      await mock.inspect();

    expect(
      uiCalls(
        before,
        "DELETE",
        `/api/admin/products/${ID.cream}`,
      ),
    ).toHaveLength(0);

    await checkbox.check();

    await confirm.click();

    await expect(
      page.getByRole("heading", {
        name: "محصول آرشیو شد",
      }),
    ).toBeVisible();

    const snapshot =
      await mock.inspect();

    const calls = uiCalls(
      snapshot,
      "DELETE",
      `/api/admin/products/${ID.cream}`,
    );

    expect(calls).toHaveLength(1);

    expect(
      calls[0].body,
    ).toEqual({
      reason: "تست آرشیو",
    });

    expect(
      snapshot.products.find(
        (product) =>
          product.id === ID.cream,
      )?.status,
    ).toBe("archived");
  },
);

/* ==================== 08. REAL DELETE ==================== */

test(
  "حذف محصول بدون وابستگی، حذف واقعی را نمایش می‌دهد",
  async ({ page, mock }) => {
    await editForm(
      page,
      ID.sun,
    );

    const open = page.getByRole(
      "button",
      {
        name: "حذف یا آرشیو محصول",
      },
    );

    await open.click();

    const dialog = page.getByRole(
      "dialog",
      {
        name: "تأیید حذف یا آرشیو",
      },
    );

    const checkbox = dialog.locator(
      "#delete-product-confirm",
    );

    const reason = dialog.locator(
      "#delete-product-reason",
    );

    const confirm = dialog.getByRole(
      "button",
      {
        name: "تأیید حذف یا آرشیو",
      },
    );

    await expect(
      dialog,
    ).toContainText(
      "ضدآفتاب آزمایشی",
    );

    await expect(
      dialog.locator(
        "#delete-product-name",
      ),
    ).toHaveCount(0);

    await expect(
      confirm,
    ).toBeDisabled();

    /*
     * Cancel must not send DELETE.
     */
    await dialog
      .getByRole("button", {
        name: "انصراف",
      })
      .click();

    await expect(
      dialog,
    ).not.toBeVisible();

    const afterCancel =
      await mock.inspect();

    expect(
      uiCalls(
        afterCancel,
        "DELETE",
        `/api/admin/products/${ID.sun}`,
      ),
    ).toHaveLength(0);

    /*
     * Reopening must start with a clean confirmation.
     */
    await open.click();

    await expect(
      reason,
    ).toHaveValue("");

    await expect(
      checkbox,
    ).not.toBeChecked();

    await reason.fill(
      "تست حذف",
    );

    await expect(
      confirm,
    ).toBeDisabled();

    await checkbox.check();

    await expect(
      confirm,
    ).toBeEnabled();

    await confirm.click();

    await expect(
      page.getByRole("heading", {
        name: "محصول حذف شد",
      }),
    ).toBeVisible();

    const snapshot =
      await mock.inspect();

    expect(
      snapshot.products.some(
        (product) =>
          product.id === ID.sun,
      ),
    ).toBe(false);

    const calls = uiCalls(
      snapshot,
      "DELETE",
      `/api/admin/products/${ID.sun}`,
    );

    expect(calls).toHaveLength(1);

    expect(
      calls[0].body,
    ).toEqual({
      reason: "تست حذف",
    });
  },
);
}
