import {
  expect,
  type APIRequestContext,
} from "@playwright/test";

import { MOCK } from "./fixture-identifiers";

export async function control(
  request: APIRequestContext,
  path: string,
  data: unknown,
) {
  const response =
    await request.post(
      `${MOCK}${path}`,
      {
        data,
      },
    );

  expect(
    response.ok(),

    `Mock control ${path}: ${response.status()}`,
  ).toBe(true);
}
