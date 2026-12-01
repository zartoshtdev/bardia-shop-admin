import {
  expect,
  test,
  MOCK,
  token,
} from "../support/isolated-test-setup";

import {
  object,
} from "../support/state-queries";

import {
  browserApi,
} from "../support/browser-bff-client";

/*
 * ============================================================
 * DIAGNOSTIC 1
 * MOCK BACKEND + NEXT.JS BFF + ORDERS PAGE
 * ============================================================
 */

export function registerMockBffDiagnosticTest(): void {
  test(
    "DIAGNOSTIC: isolate Mock, Next BFF and orders page",
    async ({ page, request }) => {
      test.setTimeout(150_000);

      const apiPath =
        "/api/admin/orders?page=1&limit=20&sort=newest";

      const direct = await request.get(
        `${MOCK}${apiPath}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeout: 15_000,
        },
      );

      console.log(
        "[DIAG] Direct memory API status:",
        direct.status(),
      );

      expect(direct.status()).toBe(200);

      const directData = object(
        await direct.json(),
      );

      console.log(
        "[DIAG] Mock order count:",
        directData.total,
      );

      const mockOrders =
        directData.items as Array<{
          number: string;
        }>;

      console.log(
        "[DIAG] Mock first order:",
        mockOrders[0]?.number,
      );

      expect(directData.total).toBe(3);

      page.on("response", (response) => {
        const url = new URL(response.url());

        if (!url.pathname.startsWith("/api/")) {
          return;
        }

        console.log(
          "[DIAG] RESPONSE",
          response.request().method(),
          url.pathname,
          response.status(),
        );
      });

      page.on("requestfailed", (request) => {
        const url = new URL(request.url());

        if (!url.pathname.startsWith("/api/")) {
          return;
        }

        console.log(
          "[DIAG] REQUEST FAILED",
          request.method(),
          url.pathname,
          request.failure()?.errorText,
        );
      });

      const navigation = await page.goto(
        "/orders",
        {
          waitUntil: "domcontentloaded",
          timeout: 90_000,
        },
      );

      console.log(
        "[DIAG] Navigation status:",
        navigation?.status() ?? "none",
      );

      console.log(
        "[DIAG] Page pathname:",
        new URL(page.url()).pathname,
      );

      const bff = await browserApi(
        page,
        "GET",
        apiPath,
      );

      console.log(
        "[DIAG] BFF GET status:",
        bff.status,
      );

      if (bff.status !== 200) {
        const body = bff.body;

        console.log(
          "[DIAG] BFF error code:",
          typeof body === "object" && body !== null
            ? (body as { code?: string }).code
            : "no-JSON",
        );
      }

      expect(
        bff.status,
        "Mock works, but BFF GET did not return 200",
      ).toBe(200);

      const bffData = object(bff.body);

      expect(bffData.total).toBe(3);

      const bffOrders =
        bffData.items as Array<{
          number: string;
        }>;

      expect(
        bffOrders.some(
          (item) =>
            item.number === "TEST-SHIP-001",
        ),
      ).toBe(true);

      console.log(
        "[DIAG] API success; waiting for actual page rendering...",
      );

      await expect(
        page.getByText("TEST-SHIP-001").first(),
      ).toBeVisible({
        timeout: 45_000,
      });
    },
  );
}

/*
 * ============================================================
 * DIAGNOSTIC 2
 * HYDRATION + AUTOMATIC ORDERS REQUEST
 * ============================================================
 */

export function registerHydrationDiagnosticTest(): void {
  test(
    "DIAGNOSTIC 2: inspect hydration and automatic orders request",
    async ({ page, request }) => {
      test.setTimeout(100_000);

      const apiRequests: string[] = [];
      const apiResponses: string[] = [];
      const failedRequests: string[] = [];
      const scriptResponses: string[] = [];
      const javascriptErrors: string[] = [];

      /*
       * Track requests initiated by the real page.
       * Do not log cookies, tokens or request bodies.
       */

      page.on("request", (req) => {
        const url = new URL(req.url());

        if (
          url.pathname.startsWith(
            "/api/admin/orders",
          )
        ) {
          apiRequests.push(
            `${req.method()} ${url.pathname}`,
          );
        }
      });

      page.on("response", (response) => {
        const url = new URL(response.url());

        if (
          url.pathname.startsWith(
            "/api/admin/orders",
          )
        ) {
          apiResponses.push(
            `${response.request().method()} ` +
              `${url.pathname} STATUS=${response.status()}`,
          );
        }

        if (
          url.pathname.startsWith("/_next/") &&
          (
            url.pathname.endsWith(".js") ||
            url.pathname.includes("/chunks/")
          )
        ) {
          scriptResponses.push(
            `${response.status()} ${url.pathname}`,
          );
        }
      });

      page.on("requestfailed", (req) => {
        const url = new URL(req.url());

        if (
          url.pathname.startsWith("/api/") ||
          url.pathname.startsWith("/_next/")
        ) {
          failedRequests.push(
            `${req.method()} ${url.pathname} ` +
              `${req.failure()?.errorText ?? "unknown"}`,
          );
        }
      });

      page.on("pageerror", (error) => {
        javascriptErrors.push(
          error.message.slice(0, 1000),
        );
      });

      page.on("console", (message) => {
        if (message.type() === "error") {
          javascriptErrors.push(
            message.text().slice(0, 1000),
          );
        }
      });

      /*
       * Verify the isolated memory backend.
       */

      const direct = await request.get(
        `${MOCK}/api/admin/orders?page=1&limit=20&sort=newest`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeout: 15_000,
        },
      );

      expect(direct.status()).toBe(200);

      const directBody = await direct.json();

      expect(directBody.total).toBe(3);

      /*
       * Open the actual orders page.
       */

      const navigation = await page.goto(
        "/orders",
        {
          waitUntil: "domcontentloaded",
          timeout: 60_000,
        },
      );

      console.log(
        "[DIAG2] Navigation:",
        navigation?.status(),
      );

      /*
       * Diagnostic observation window.
       * This is not a replacement for normal test assertions.
       */

      await page.waitForTimeout(15_000);

      /*
       * Inspect page state after React had an opportunity
       * to hydrate and run its effects.
       */

      const browserState = await page.evaluate(() => {
        const scripts = Array.from(
          document.querySelectorAll<HTMLScriptElement>(
            "script[src]",
          ),
        );

        const nextScripts = scripts.filter(
          (script) =>
            script.src.includes("/_next/"),
        );

        const resources = performance
          .getEntriesByType("resource")
          .filter(
            (entry) =>
              entry.name.includes("/_next/"),
          );

        return {
          readyState: document.readyState,

          pathname: window.location.pathname,

          nextScriptCount: nextScripts.length,

          nextResourceCount: resources.length,

          bodyText:
            document.body.innerText.slice(
              0,
              1200,
            ),

          loadingVisible:
            document.body.innerText.includes(
              "در حال دریافت سفارش‌ها...",
            ),

          orderVisible:
            document.body.innerText.includes(
              "TEST-SHIP-001",
            ),
        };
      });

      console.log(
        "\n========== HYDRATION DIAGNOSTIC ==========",
      );

      console.log(
        "[DIAG2] Browser state:",
        JSON.stringify(
          browserState,
          null,
          2,
        ),
      );

      console.log(
        "[DIAG2] Automatic API requests:",
        JSON.stringify(
          apiRequests,
          null,
          2,
        ),
      );

      console.log(
        "[DIAG2] Automatic API responses:",
        JSON.stringify(
          apiResponses,
          null,
          2,
        ),
      );

      console.log(
        "[DIAG2] Failed requests:",
        JSON.stringify(
          failedRequests,
          null,
          2,
        ),
      );

      console.log(
        "[DIAG2] JavaScript errors:",
        JSON.stringify(
          javascriptErrors,
          null,
          2,
        ),
      );

      console.log(
        "[DIAG2] Next.js script responses:",
        JSON.stringify(
          scriptResponses.slice(0, 25),
          null,
          2,
        ),
      );

      console.log(
        "========== END DIAGNOSTIC ==========\n",
      );

      /*
       * Final assertion checks the actual UI,
       * not only the API response.
       */

      if (!browserState.orderVisible) {
        if (javascriptErrors.length > 0) {
          throw new Error(
            "Orders UI did not render. " +
              "JavaScript errors were detected. " +
              "Inspect [DIAG2] JavaScript errors.",
          );
        }

        if (apiRequests.length === 0) {
          throw new Error(
            "OrdersManager did not issue its automatic API request. " +
              "Possible hydration or client-effect problem. " +
              "Inspect Next.js script responses.",
          );
        }

        if (apiResponses.length === 0) {
          throw new Error(
            "OrdersManager initiated an API request, " +
              "but no completed response was observed. " +
              "Inspect failed requests and request routing.",
          );
        }

        throw new Error(
          "The orders API responded, but the UI did not render orders. " +
            "Inspect response validation and React state management.",
        );
      }

      await expect(
        page.getByText("TEST-SHIP-001").first(),
      ).toBeVisible();
    },
  );
}