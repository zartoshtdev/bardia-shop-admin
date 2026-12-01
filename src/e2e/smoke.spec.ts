import { test, expect } from "@playwright/test";

test(
  "unauthenticated visitors are redirected to login",
  async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/login$/);

    await expect(
      page.getByRole("heading", {
        name: "ورود به پنل مدیریت",
      }),
    ).toBeVisible();
  },
);

test(
  "unauthenticated visitors cannot open the dashboard directly",
  async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/login$/);

    await expect(
      page.getByRole("heading", {
        name: "ورود به پنل مدیریت",
      }),
    ).toBeVisible();
  },
);