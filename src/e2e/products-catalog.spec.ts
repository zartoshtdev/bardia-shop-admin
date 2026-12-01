import { randomUUID } from "node:crypto";

import type { Page } from "@playwright/test";

import {
  test,
  expect,
  ID,
  seedProducts,
  uiCalls,
} from "./products-fixture";

function rows(page: Page) {
  return page.locator("tbody tr");
}

async function openProducts(
  page: Page,
  expectedCount = 2,
) {
  await page.goto("/products");

  await expect(
    page.getByRole("heading", {
      name: "مدیریت محصولات",
    }),
  ).toBeVisible();

  await expect(rows(page)).toHaveCount(
    expectedCount,
  );
}

test(
  "فهرست فقط از Mock می‌آید و لینک‌ها شناسه محصول دارند",
  async ({ page, mock }) => {
    await openProducts(page);

    await expect(
      page.getByRole("link", {
        name: "افزودن محصول",
      }),
    ).toHaveAttribute(
      "href",
      "/products/new",
    );

    await expect(
      page.locator(
        `tbody a[href="/products/${ID.cream}/edit"]`,
      ),
    ).toHaveCount(1);

    await expect(
      page.locator(
        `tbody a[href="/products/${ID.cream}"]`,
      ),
    ).toHaveCount(1);

    const snapshot = await mock.inspect();

    expect(
      uiCalls(
        snapshot,
        "GET",
        "/api/auth/owner/me",
      ).length,
    ).toBeGreaterThan(0);

    expect(
      uiCalls(
        snapshot,
        "GET",
        "/api/admin/products?",
      ).length,
    ).toBeGreaterThan(0);
  },
);

test(
  "جستجو با SKU و وضعیت در URL ثبت می‌شود",
  async ({ page, mock }) => {
    await openProducts(page);

    // 1. Search for the exact SKU.
    await page
      .locator("#products-search")
      .fill("SUN-001");

    // 2. Wait until the search query is reflected in the URL.
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/products" &&
        url.searchParams.get("q") === "SUN-001",
    );

    // 3. Verify the search result before applying status.
    await expect(rows(page)).toHaveCount(1);

    await expect(rows(page)).toContainText(
      "ضدآفتاب آزمایشی",
    );

    // 4. Apply the published status filter.
    await page
      .locator("#products-status")
      .selectOption("published");

    // 5. Both filters must remain in the URL.
    // This assertion detects accidental loss of the SKU query.
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/products" &&
        url.searchParams.get("q") === "SUN-001" &&
        url.searchParams.get("status") === "published",
    );

    await expect(
      page.locator("#products-status"),
    ).toHaveValue("published");

    // 6. Wait for the actual filtered GET request.
    // Do not inspect the Mock immediately after rows become empty.
    await expect
      .poll(
        async () => {
          const snapshot = await mock.inspect();

          const calls = uiCalls(
            snapshot,
            "GET",
            "/api/admin/products?",
          );

          return calls.some((call) => {
            const url = new URL(
              call.path,
              "http://localhost",
            );

            return (
              url.searchParams.get("q") === "SUN-001" &&
              url.searchParams.get("status") === "published"
            );
          });
        },
        {
          message:
            "درخواست GET با هر دو فیلتر SKU و وضعیت ثبت نشد.",
          timeout: 15000,
        },
      )
      .toBe(true);

    // 7. Wait for the completed empty-results state.
    // Zero rows during loading is not a valid search result.
    await expect(
      page.getByText(
        "محصولی با این فیلترها پیدا نشد.",
        { exact: true },
      ),
    ).toBeVisible();

    // 8. Verify the actual final result.
    await expect(rows(page)).toHaveCount(0);
  },
);

test(
  "فیلتر چند برند OR و قیمت مؤثر واقعی",
  async ({ page, mock }) => {
    await openProducts(page);

    await page
      .locator("summary")
      .filter({
        hasText: "برندها",
      })
      .click();

    const group = page.getByRole("group", {
      name: "برندهای فیلتر",
    });

    const brandA = group.getByRole(
      "checkbox",
      {
        name: "برند الف",
      },
    );

    const brandB = group.getByRole(
      "checkbox",
      {
        name: "برند ب",
      },
    );

    /*
     * این checkbox از URL کنترل می‌شود.
     *
     * check() بلافاصله بعد از کلیک،
     * وضعیت را بررسی می‌کند؛ در حالی که
     * router.replace ممکن است هنوز
     * به‌روزرسانی URL را تمام نکرده باشد.
     *
     * ابتدا کلیک می‌کنیم و سپس منتظر
     * همگام‌شدن وضعیت واقعی می‌مانیم.
     */

    await brandA.click();

    await expect
      .poll(() => {
        return new URL(
          page.url(),
        ).searchParams.get("brand_id");
      })
      .toBe(ID.brandA);

    await expect(brandA).toBeChecked();

    await brandB.click();

    await expect
      .poll(() => {
        const value =
          new URL(
            page.url(),
          ).searchParams.get("brand_id") ?? "";

        return value
          .split(",")
          .filter(Boolean)
          .length;
      })
      .toBe(2);

    await expect(brandA).toBeChecked();
    await expect(brandB).toBeChecked();

    const selectedBrands = new Set(
      (
        new URL(
          page.url(),
        ).searchParams.get("brand_id") ?? ""
      )
        .split(",")
        .filter(Boolean),
    );

    expect(selectedBrands).toEqual(
      new Set([
        ID.brandA,
        ID.brandB,
      ]),
    );

    await expect(rows(page)).toHaveCount(2);

    const snapshot = await mock.inspect();

    const requests = uiCalls(
      snapshot,
      "GET",
      "/api/admin/products?",
    );

    expect(
      requests.some((call) => {
        const url = new URL(
          call.path,
          "http://127.0.0.1",
        );

        const value =
          url.searchParams.get("brand_id") ?? "";

        const ids = new Set(
          value.split(",").filter(Boolean),
        );

        return (
          ids.has(ID.brandA) &&
          ids.has(ID.brandB)
        );
      }),
    ).toBe(true);

    /*
     * بررسی قیمت مؤثر تخفیف‌دار
     */

    await page
      .locator("summary")
      .filter({
        hasText: "فیلترهای پیشرفته",
      })
      .click();

    await page
      .locator("#products-discount")
      .selectOption("true");

    await page
      .getByRole("button", {
        name: "اعمال فیلترهای پیشرفته",
      })
      .click();

    await expect(rows(page)).toHaveCount(1);

    await expect(rows(page)).toContainText(
      "کرم آزمایشی",
    );

    await expect(rows(page)).toContainText(
      "۲۲۰٬۰۰۰",
    );

    await expect
      .poll(() => {
        return new URL(
          page.url(),
        ).searchParams.get("discount");
      })
      .toBe("true");
  },
);

test(
  "صفحه‌بندی سروری، لینک جزئیات و تصویر",
  async ({ page, mock }) => {
    const source = seedProducts()[0];

    const products = Array.from(
      {
        length: 12,
      },
      (_, index) => {
        const id = randomUUID();

        return {
          ...structuredClone(source),

          id,

          name: `کرم آزمایشی ${index + 1}`,

          created_at: new Date(
            Date.now() - index * 60_000,
          ).toISOString(),

          variants: source.variants.map(
            (variant) => ({
              ...variant,

              id: randomUUID(),

              sku: `CREAM-${100 + index}`,

              product_id: id,
            }),
          ),
        };
      },
    );

    await mock.reset({
      products,
    });

    await openProducts(page, 12);

    await page
      .locator("#products-limit")
      .selectOption("10");

    await expect(rows(page)).toHaveCount(10);

    await page
      .getByRole("navigation", {
        name: "صفحه‌بندی محصولات",
      })
      .getByRole("button", {
        name: "بعدی",
      })
      .click();

    await expect(rows(page)).toHaveCount(2);

    await expect(page).toHaveURL(
      /page=2/,
    );

    const snapshot = await mock.inspect();

    expect(
      uiCalls(
        snapshot,
        "GET",
        "/api/admin/products?",
      ).some(
        (call) =>
          call.path.includes("page=2") &&
          call.path.includes("limit=10"),
      ),
    ).toBe(true);

    await expect(
      page.locator("tbody img").first(),
    ).toHaveAttribute(
      "src",
      new RegExp(
        `/api/media/${ID.media}`,
      ),
    );
  },
);

test(
  "موبایل: کارت‌ها و لینک جزئیات بدون جدول دسکتاپ",
  async ({ page, mock }) => {
    void mock;

    await page.setViewportSize({
      width: 390,
      height: 844,
    });

    await page.goto("/products");

    const cards = page.getByRole("list", {
      name: "محصولات",
    });

    await expect(cards).toBeVisible();

    await expect(
      cards.getByRole("listitem"),
    ).toHaveCount(2);

    await expect(
      cards.getByRole("link", {
        name: /جزئیات محصول کرم آزمایشی/,
      }),
    ).toHaveAttribute(
      "href",
      `/products/${ID.cream}`,
    );
  },
);

test(
  "بدون نشست معتبر پنل محصولات نمایش داده نمی‌شود",
  async ({ page, context, mock }) => {
    void mock;

    await context.clearCookies();

    await page.goto("/products");

    await expect(page).toHaveURL(
      /\/login(?:\?|$)/,
    );

    await expect(
      page.getByRole("heading", {
        name: "مدیریت محصولات",
      }),
    ).toHaveCount(0);
  },
);