import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { browserApi } from "./browser-client";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browserApi", () => {
  it("sends requests only to the same-origin BFF", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('{"ok":true}', {
        headers: {
          "Content-Type": "application/json",
        },
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(
      browserApi("/api/auth/me"),
    ).resolves.toEqual({
      ok: true,
    });

    expect(fetchMock).toHaveBeenCalledOnce();

    const [path, init] = fetchMock.mock.calls[0];

    expect(path).toBe("/api/auth/me");

    expect(init).toMatchObject({
      credentials: "same-origin",
      cache: "no-store",
      redirect: "manual",
    });

    expect(
      init.headers.has("Authorization"),
    ).toBe(false);

    expect(
      init.headers.get("X-Requested-With"),
    ).toBe("XMLHttpRequest");
  });

  it("serializes JSON request bodies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('{"ok":true}', {
        headers: {
          "Content-Type": "application/json",
        },
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await browserApi("/api/auth/login", {
      method: "POST",
      json: {
        phone: "09123456789",
      },
    });

    const init = fetchMock.mock.calls[0][1];

    expect(init.body).toBe(
      '{"phone":"09123456789"}',
    );

    expect(
      init.headers.get("Content-Type"),
    ).toBe("application/json");
  });

  it("rejects Bearer tokens from browser code", async () => {
    await expect(
      browserApi("/api/auth/me", {
        headers: {
          Authorization: "Bearer example",
        },
      }),
    ).rejects.toThrow(
      "Admin bearer tokens must never",
    );
  });

  it("rejects external URLs", async () => {
    await expect(
      browserApi("https://example.com/api/private"),
    ).rejects.toThrow(
      "Browser API paths must be same-origin",
    );
  });

  it("rejects paths outside the BFF", async () => {
    await expect(
      browserApi("/products"),
    ).rejects.toThrow(
      "Browser API paths must be same-origin",
    );
  });

  it("rejects encoded path traversal", async () => {
    await expect(
      browserApi("/api/%2e%2e/private"),
    ).rejects.toThrow(
      "Browser API paths must be same-origin",
    );
  });

  it("rejects GET requests with bodies", async () => {
    await expect(
      browserApi("/api/auth/me", {
        method: "GET",
        json: {},
      }),
    ).rejects.toThrow(
      "GET requests must not include a body.",
    );
  });

  it("normalizes network failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new TypeError("Sensitive URL"),
      ),
    );

    await expect(
      browserApi("/api/auth/me"),
    ).rejects.toMatchObject({
      status: null,
      code: "NETWORK_ERROR",
      message: "Network unavailable.",
    });
  });
});