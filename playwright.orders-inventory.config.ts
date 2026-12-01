import { defineConfig } from "@playwright/test";

/**
 * Orders + Inventory E2E
 *
 * Isolated environments:
 *
 * Next.js:
 * http://127.0.0.1:3112
 *
 * Memory Backend:
 * http://127.0.0.1:3199
 *
 * No real backend.
 * No PostgreSQL.
 */

const HOST = "127.0.0.1";

const MOCK_ORIGIN = `http://${HOST}:3199`;

const FRONTEND_ORIGIN = `http://${HOST}:3112`;

export default defineConfig({
  testDir: "./src/e2e",

  testMatch: "orders-inventory.spec.ts",

  fullyParallel: false,

  workers: 1,

  timeout: 60_000,

  expect: {
    timeout: 15_000,
  },

  retries: 0,

  reporter: [
    ["list"],

    [
      "html",
      {
        outputFolder:
          "playwright-report-orders-inventory",

        open: "never",
      },
    ],
  ],

  use: {
    baseURL: FRONTEND_ORIGIN,

    channel: "chrome",

    trace: "retain-on-failure",

    screenshot: "only-on-failure",

    video: "retain-on-failure",
  },

  webServer: [
    {
      command:
        "node src/e2e/mock/orders-inventory-backend.mjs",

      url:
        `${MOCK_ORIGIN}/__test__/health`,

      reuseExistingServer: false,

      timeout: 30_000,

      env: {
        ORDERS_INVENTORY_E2E_ONLY: "1",
      },
    },

    {
      /*
       * IMPORTANT:
       *
       * Bind Next.js explicitly to 127.0.0.1.
       *
       * Previously, Next.js used its default
       * development hostname while Playwright
       * accessed it through 127.0.0.1.
       *
       * Matching the host may resolve the
       * development-origin/HMR rejection.
       */

      command:
        "npm run dev -- -p 3112 -H 127.0.0.1",

      url: FRONTEND_ORIGIN,

      reuseExistingServer: false,

      timeout: 120_000,

      env: {
        BACKEND_ORIGIN: MOCK_ORIGIN,

        ADMIN_APP_ORIGIN: FRONTEND_ORIGIN,

        NODE_ENV: "development",

        NEXT_TELEMETRY_DISABLED: "1",

        ORDERS_INVENTORY_E2E_ONLY: "1",
      },
    },
  ],
});