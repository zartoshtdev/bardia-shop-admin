import {
  randomBytes,
} from "node:crypto";

import {
  expect,
  test as base,
  type APIRequestContext,
} from "@playwright/test";

import {
  originalAttributes,
  originalCategories,
} from "./category-attribute-seed-data";

import type {
  Mock,
  Seed,
  Snapshot,
} from "./category-attribute-test-types";

/*
 * ==========================================
 * ISOLATED TEST ORIGINS
 * ==========================================
 *
 * These ports must not change.
 *
 * 3101: Isolated Next.js frontend
 * 3199: Mock backend
 */

const MOCK_ORIGIN =
  "http://127.0.0.1:3199";

const UI_ORIGIN =
  "http://127.0.0.1:3101";

/*
 * ==========================================
 * MOCK BACKEND CONTROL
 * ==========================================
 */

async function control(
  request: APIRequestContext,
  route: string,
  data: unknown,
) {
  const result = await request.post(
    `${MOCK_ORIGIN}${route}`,
    {
      data,
    },
  );

  expect(
    result.ok(),
    `Mock control failed (${route}): ${result.status()}`,
  ).toBe(true);
}

/*
 * ==========================================
 * ISOLATED PLAYWRIGHT FIXTURE
 * ==========================================
 *
 * The original setup sequence is preserved:
 *
 * 1. Verify isolated frontend origin.
 * 2. Generate session token.
 * 3. Reset mock backend.
 * 4. Set isolated session cookie.
 * 5. Provide mock controls to the test.
 */

export const test = base.extend<{
  mock: Mock;
}>({
  mock: async (
    {
      context,
      request,
    },
    use,
    testInfo,
  ) => {
    /*
     * Never run this fixture against
     * another frontend origin.
     */

    if (
      testInfo.project.use.baseURL !==
      UI_ORIGIN
    ) {
      throw new Error(
        "STOP: use only playwright.categories.config.ts (isolated 3101/3199).",
      );
    }

    /*
     * Generate an isolated session token.
     */

    const token = randomBytes(32)
      .toString("base64url");

    /*
     * Reset the mock backend.
     *
     * Keep the same seed values and
     * override order as the original.
     */

    const reset = async (
      overrides: Partial<Seed> = {},
    ) => {
      await control(
        request,
        "/__test__/reset",
        {
          token,

          categories:
            originalCategories(),

          attributes:
            originalAttributes(),

          audit: [],

          authorized: true,

          ...overrides,
        },
      );
    };

    /*
     * Initial reset.
     */

    await reset();

    /*
     * Set the original session cookie.
     */

    await context.addCookies([
      {
        name:
          "admin_session_dev",

        value: token,

        url: UI_ORIGIN,

        httpOnly: true,

        secure: false,

        sameSite: "Strict",
      },
    ]);

    /*
     * Expose the original mock methods.
     */

    await use({
      reset,

      rule: (rule) =>
        control(
          request,
          "/__test__/rule",
          {
            token,
            ...rule,
          },
        ),

      inspect: async () => {
        const response =
          await request.get(
            `${MOCK_ORIGIN}/__test__/inspect?token=${token}`,
          );

        expect(
          response.ok(),
        ).toBe(true);

        return (
          await response.json()
        ) as Snapshot;
      },
    });
  },
});

/*
 * ==========================================
 * SHARED PLAYWRIGHT ASSERTIONS
 * ==========================================
 */

export { expect };