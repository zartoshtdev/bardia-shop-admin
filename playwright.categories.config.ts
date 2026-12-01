import { defineConfig, devices } from '@playwright/test';

const FRONTEND = 'http://127.0.0.1:3101';
const MOCK = 'http://127.0.0.1:3199';

export default defineConfig({
  testDir: './src/e2e',

  testMatch: '**/categories-attributes*.spec.ts',

  fullyParallel: true,

  workers: 2,

  timeout: 60_000,

  expect: {
    timeout: 12_000,
  },

  retries: 0,

  reporter: [
    ['list'],
    [
      'html',
      {
        open: 'never',
        outputFolder: 'playwright-categories-report',
      },
    ],
  ],

  outputDir: 'test-results-categories',

  use: {
    ...devices['Desktop Chrome'],

    channel: 'chrome',

    baseURL: FRONTEND,

    trace: 'retain-on-failure',

    screenshot: 'only-on-failure',

    video: 'retain-on-failure',
  },

  webServer: [
    {
      command: 'node src/e2e/mock/categories-backend.mjs',

      url: `${MOCK}/__test__/health`,

      timeout: 30_000,

      reuseExistingServer: false,
    },

   {
  command:
    'node node_modules/next/dist/bin/next dev -p 3101 -H 127.0.0.1',

  url: FRONTEND,

  env: {
    BACKEND_ORIGIN: MOCK,

    ADMIN_APP_ORIGIN: FRONTEND,

    NODE_ENV: 'development',

    NEXT_TELEMETRY_DISABLED: '1',
  },

  timeout: 120_000,

  reuseExistingServer: false,
},
  ],
});