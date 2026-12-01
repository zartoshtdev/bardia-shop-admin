import {
  test,
  expect,
  uiCalls,
} from "../../products-fixture";

import {
  createForm,
  formAlert,
} from "../support/product-form-helpers";

export function registerProductDuplicateSkuTests(): void {
/* ==================== 03. DUPLICATE SKU ==================== */

test(
  "SKU تکراری، فرم را حفظ می‌کند",
  async ({ page, mock }) => {
    await createForm(
      page,
      "CREAM-001",
    );

    await page
      .getByRole("button", {
        name: "ثبت محصول",
      })
      .click();

    /*
     * Next.js has its own route announcer.
     * Select only the actual SKU alert.
     */
    await expect(
      formAlert(
        page,
        /SKU|تکراری/,
      ),
    ).toContainText(
      /SKU|تکراری/,
    );

    await expect(
      page.locator("#product-name"),
    ).toHaveValue(
      "محصول جدید آزمایشی",
    );

    const snapshot =
      await mock.inspect();

    expect(
      uiCalls(
        snapshot,
        "POST",
        "/api/admin/products",
      ),
    ).toHaveLength(1);

    expect(
      snapshot.products,
    ).toHaveLength(2);
  },
);
}
