import { describe, expect, it } from "vitest";
import { ApiError } from "./api-error";
import {
  readResponseBody,
  unwrapApiResponse,
} from "./read-response";

describe("HTTP response parsing", () => {
  it("reads successful JSON responses", async () => {
    const response = new Response(
      '{"role":"shared-admin"}',
      {
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    await expect(
      unwrapApiResponse(response),
    ).resolves.toEqual({
      role: "shared-admin",
    });
  });

  it("supports empty responses", async () => {
    const response = new Response(null, {
      status: 204,
    });

    await expect(
      readResponseBody(response),
    ).resolves.toBeNull();
  });

  it("normalizes coded API errors", async () => {
    const response = new Response(
      '{"code":"RATE_LIMIT","message":"Try again later"}',
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    await expect(
      unwrapApiResponse(response),
    ).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMIT",
    });
  });

  it("supports JSON-string errors", async () => {
    const response = new Response(
      '"Owner bootstrap required"',
      {
        status: 503,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    await expect(
      unwrapApiResponse(response),
    ).rejects.toMatchObject({
      status: 503,
      message: "Owner bootstrap required",
    });
  });

  it("rejects malformed successful JSON", async () => {
    const response = new Response("{bad-json", {
      headers: {
        "Content-Type": "application/json",
      },
    });

    await expect(
      unwrapApiResponse(response),
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it("rejects unexpected HTML success responses", async () => {
    const response = new Response(
      "<html>proxy</html>",
      {
        headers: {
          "Content-Type": "text/html",
        },
      },
    );

    await expect(
      unwrapApiResponse(response),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("does not expose HTML error pages", async () => {
    const response = new Response(
      "<html>Bad Gateway</html>",
      {
        status: 502,
        headers: {
          "Content-Type": "text/html",
        },
      },
    );

    await expect(
      unwrapApiResponse(response),
    ).rejects.toMatchObject({
      status: 502,
      message: "The server could not complete the request.",
    });
  });
});