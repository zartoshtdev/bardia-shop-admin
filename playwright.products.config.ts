import { defineConfig, devices } from "@playwright/test";

const UI = "http://127.0.0.1:3111";
const MOCK = "http://127.0.0.1:3198";

export default defineConfig({
  testDir: "./src/e2e",

  testMatch: "products-*.spec.ts",

  fullyParallel: true,
  workers: 2,
  retries: 0,

  timeout: 60_000,

  expect: {
    timeout: 12_000,
  },

  reporter: [
    ["list"],
    [
      "html",
      {
        open: "never",
        outputFolder: "playwright-products-report",
      },
    ],
  ],

  outputDir: "test-results-products",

  use: {
    ...devices["Desktop Chrome"],

    channel: "chrome",

    baseURL: UI,

    trace: "retain-on-failure",
    screenshot: "only-on-failure",

    video: "off",
  },

  webServer: [
    {
      command:
        "node src/e2e/mock/products-backend.mjs",

      url: `${MOCK}/__test__/health`,

      timeout: 30_000,

      reuseExistingServer: false,

      env: {
        PRODUCTS_E2E_ONLY: "1",
      },
    },

    {
      command:
        "node node_modules/next/dist/bin/next dev -p 3111 -H 127.0.0.1",

      url: `${UI}/login`,

      env: {
        BACKEND_ORIGIN: MOCK,

        ADMIN_APP_ORIGIN: UI,

        NODE_ENV: "development",

        NEXT_TELEMETRY_DISABLED: "1",
      },

      timeout: 120_000,

      reuseExistingServer: false,
    },
  ],
});