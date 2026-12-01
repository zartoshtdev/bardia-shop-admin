import { randomBytes } from "node:crypto";

import {
  expect,
  test as base,
} from "@playwright/test";

import {
  UI,
  MOCK,
} from "./fixture-identifiers";

import { seed } from "./product-seed";

import type {
  Mock,
  Snapshot,
} from "./mock-contracts";

import { control } from "./mock-control";

export const test =
  base.extend<{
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
      if (
        testInfo.project.use.baseURL !==
        UI
      ) {
        throw new Error(
          "STOP: run only with playwright.products.config.ts",
        );
      }

      const health =
        await request.get(
          `${MOCK}/__test__/health`,
        );

      if (
        !health.ok() ||
        (
          await health.json()
        ).service !==
          "products-e2e-mock"
      ) {
        throw new Error(
          "STOP: products mock is not running on 3198",
        );
      }

      // Block browser requests to
      // origins outside isolated frontend.

      await context.route(
        /^https?:\/\//,

        (route) => {
          const address =
            new URL(
              route.request().url(),
            );

          return address.origin ===
            UI
            ? route.continue()
            : route.abort();
        },
      );

      const token =
        randomBytes(32).toString(
          "base64url",
        );

      const reset = (
        overrides: Partial<
          ReturnType<
            typeof seed
          >
        > = {},
      ) =>
        control(
          request,
          "/__test__/reset",
          {
            token,

            ...seed(),

            ...overrides,
          },
        );

      await reset();

      await context.addCookies([
        {
          name:
            "admin_session_dev",

          value:
            token,

          url:
            UI,

          httpOnly:
            true,

          secure:
            false,

          sameSite:
            "Strict",
        },
      ]);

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
              `${MOCK}/__test__/inspect?token=${token}`,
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
