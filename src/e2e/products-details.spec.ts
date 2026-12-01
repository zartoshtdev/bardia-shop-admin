import {
  test,
  expect,
  ID,
  uiCalls,
} from "./products-fixture";

test(
  "جزئیات واقعی: گالری، تنوع، موجودی سری و تاریخچه",
  async ({ page, mock }) => {
    await page.goto(
      `/products/${ID.cream}`,
    );

    await expect(
      page.getByRole("heading", {
        name: "کرم آزمایشی",
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: /تمام تنوع‌ها/,
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "موجودی تنوع‌ها",
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "تاریخچه محصول",
      }),
    ).toBeVisible();

    await expect(
      page.getByText("BATCH-001"),
    ).toBeVisible();

    await expect(
      page.getByText("e2e-admin"),
    ).toBeVisible();

    await expect(
      page.getByRole("link", {
        name: "ویرایش محصول",
      }),
    ).toHaveAttribute(
      "href",
      `/products/${ID.cream}/edit`,
    );

    const snapshot = await mock.inspect();

    const lotRequests = uiCalls(
      snapshot,
      "GET",
      "/api/admin/inventory/lots?",
    );

    expect(
      lotRequests.some((call) =>
        call.path.includes(
          `variant_id=${ID.creamVariant}`,
        ),
      ),
    ).toBe(true);

    const historyRequests = uiCalls(
      snapshot,
      "GET",
      "/api/admin/audit?",
    );

    expect(
      historyRequests.some(
        (call) =>
          call.path.includes(
            "entity=product",
          ) &&
          call.path.includes(
            `entity_id=${ID.cream}`,
          ),
      ),
    ).toBe(true);
  },
);

test(
  "محصول ناموجود پیام خطا دارد و PUT اجرا نمی‌شود",
  async ({ page, mock }) => {
    await page.goto(
      "/products/00000000-0000-4000-8000-000000000999",
    );

    /*
     * در Next.js یک اعلان مسیر
     * با role=alert وجود دارد.
     *
     * فقط هشدار مربوط به
     * محصول ناموجود را انتخاب می‌کنیم.
     */

    const notFoundAlert = page
      .getByRole("alert")
      .filter({
        hasText:
          "محصول موردنظر پیدا نشد.",
      });

    await expect(
      notFoundAlert,
    ).toContainText(
      "محصول موردنظر پیدا نشد.",
    );

    const snapshot = await mock.inspect();

    expect(
      uiCalls(
        snapshot,
        "PUT",
        "/api/admin/products/",
      ),
    ).toHaveLength(0);
  },
);

test(
  "صفحه ویرایش از GET جزئیات کامل استفاده می‌کند",
  async ({ page, mock }) => {
    await page.goto(
      `/products/${ID.cream}/edit`,
    );

    await expect(
      page.locator(
        `#price-${ID.creamVariant}`,
      ),
    ).toHaveValue("250000");

    await expect(
      page.locator(
        `#variant-${ID.creamVariant}-discount`,
      ),
    ).toHaveValue("220000");

    const snapshot = await mock.inspect();

    const requests = uiCalls(
      snapshot,
      "GET",
      `/api/admin/products/${ID.cream}`,
    );

    expect(requests.length).toBeGreaterThan(
      0,
    );
  },
);

// This content is unavailable or could not be found.