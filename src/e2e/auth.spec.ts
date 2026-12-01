import { test, expect } from "@playwright/test";

test.describe("owner authentication", () => {
  test("shows an error for invalid login credentials", async ({
    page,
  }) => {
    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Invalid credentials",
          error: "Unauthorized",
          statusCode: 401,
        }),
      });
    });

    await page.goto("/login");

    await page
      .getByLabel("شماره موبایل")
      .fill("09123456789");

    // Select the actual password input.
    // Avoid exact label matching because of the required marker.
    await page
      .locator('input[name="password"]')
      .fill("Example-password-2026!");

    await page
      .getByRole("button", {
        name: "ورود به پنل",
      })
      .click();

 await expect(
  page.getByRole("alert").filter({
    hasText: "شماره موبایل یا رمز عبور نادرست است.",
  }),
).toBeVisible();

    await expect(page).toHaveURL(/\/login$/);
  });

  test("requests OTP only after user action", async ({
    page,
  }) => {
    let otpRequests = 0;

    await page.route("**/api/auth/otp", async (route) => {
      otpRequests += 1;

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          challenge_id:
            "3fa85f64-5717-4562-b3fc-2c963f66afa6",
          expires_in: 300,
          resend_after: 60,
        }),
      });
    });

    await page.goto("/recover-password");

    expect(otpRequests).toBe(0);

    await page
      .getByRole("button", {
        name: "ارسال کد تأیید",
      })
      .click();

    await expect(
      page.getByLabel("کد شش‌رقمی تأیید"),
    ).toBeVisible();

    expect(otpRequests).toBe(1);
  });

  test("submits only backend-supported password fields", async ({
    page,
  }) => {
    let submittedBody: unknown = null;

    const challengeId =
      "3fa85f64-5717-4562-b3fc-2c963f66afa6";

    await page.route("**/api/auth/otp", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          challenge_id: challengeId,
          expires_in: 300,
          resend_after: 60,
        }),
      });
    });

    await page.route(
      "**/api/auth/password",
      async (route) => {
        submittedBody = route.request().postDataJSON();

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            changed: true,
            login_required: true,
          }),
        });
      },
    );

    await page.goto("/recover-password");

    await page
      .getByRole("button", {
        name: "ارسال کد تأیید",
      })
      .click();

    await page
      .getByLabel("کد شش‌رقمی تأیید")
      .fill("۱۲۳۴۵۶");

    await page
      .getByLabel("رمز عبور جدید")
      .fill("Example-password-2026!");

    await page
      .getByLabel("تکرار رمز عبور")
      .fill("Example-password-2026!");

    await page
      .getByRole("button", {
        name: "ثبت رمز جدید",
      })
      .click();

    await expect(page).toHaveURL(/\/login$/);

    expect(submittedBody).toEqual({
      purpose: "owner-password",
      challenge_id: challengeId,
      code: "123456",
      password: "Example-password-2026!",
    });
  });
});