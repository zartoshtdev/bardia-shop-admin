import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));

import { assertSameOrigin } from "./assert-same-origin";

const APP_ORIGIN = "http://localhost:3001";

function createRequest(
  headers: Record<string, string>,
): Request {
  return new Request(`${APP_ORIGIN}/api/auth/login`, {
    method: "POST",
    headers,
  });
}

beforeEach(() => {
  vi.stubEnv("ADMIN_APP_ORIGIN", APP_ORIGIN);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("assertSameOrigin", () => {
  it("accepts a valid same-origin request", () => {
    const request = createRequest({
      Origin: APP_ORIGIN,
      "X-Requested-With": "XMLHttpRequest",
      "Sec-Fetch-Site": "same-origin",
    });

    expect(() => assertSameOrigin(request)).not.toThrow();
  });

  it("rejects a cross-origin request", () => {
    const request = createRequest({
      Origin: "https://attacker.example",
      "X-Requested-With": "XMLHttpRequest",
    });

    expect(() => assertSameOrigin(request)).toThrow();
  });

  it("rejects a missing Origin", () => {
    const request = createRequest({
      "X-Requested-With": "XMLHttpRequest",
    });

    expect(() => assertSameOrigin(request)).toThrow();
  });

  it("rejects requests without the required custom header", () => {
    const request = createRequest({
      Origin: APP_ORIGIN,
    });

    expect(() => assertSameOrigin(request)).toThrow();
  });

  it("rejects cross-site fetch metadata", () => {
    const request = createRequest({
      Origin: APP_ORIGIN,
      "X-Requested-With": "XMLHttpRequest",
      "Sec-Fetch-Site": "cross-site",
    });

    expect(() => assertSameOrigin(request)).toThrow();
  });
});