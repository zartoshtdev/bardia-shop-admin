import {
  test,
  expect,
  ID,
  uiCalls,
} from "../../products-fixture";

import {
  createForm,
} from "../support/product-form-helpers";

export function registerProductCreateTests(): void {
/* ==================== 02. CREATE PRODUCT ==================== */

test(
  "ایجاد محصول: درخواست POST دقیق و SKU جدید بدون ID",
  async ({ page, mock }) => {
    await createForm(page);

    await page
      .getByRole("button", {
        name: "ثبت محصول",
      })
      .click();

    await expect(page).toHaveURL(
      /\/products\?q=/,
    );

    const snapshot =
      await mock.inspect();

    const calls = uiCalls(
      snapshot,
      "POST",
      "/api/admin/products",
    );

    expect(calls).toHaveLength(1);

    expect(
      calls[0].body,
    ).toMatchObject({
      name: "محصول جدید آزمایشی",

      category_id: ID.category,

      status: "draft",

      images: [],

      variants: [
        {
          sku: "NEW-001",

          price_toman: "120000",

          active: true,

          options: {},

          images: [],
        },
      ],
    });

    const variant = (
      calls[0].body as {
        variants: Array<
          Record<string, unknown>
        >;
      }
    ).variants[0];

    expect(
      variant,
    ).not.toHaveProperty("id");

    expect(
      variant,
    ).not.toHaveProperty("physical");
  },
);
}
