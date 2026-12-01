import { describe, expect, it } from "vitest";
import { ApiError, toApiError } from "./api-error";

describe("toApiError", () => {
  it("supports coded validation errors and field paths", () => {
    const error = toApiError(400, {
      code: "VALIDATION_ERROR",
      message: "Password must have 15-128 characters",
      field: "body.password",
    });

    expect(error).toBeInstanceOf(ApiError);

    expect(error).toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      field: "body.password",
      message: "Password must have 15-128 characters",
    });
  });

  it("supports NestJS-style errors", () => {
    const error = toApiError(400, {
      message: "Owner already initialized",
      error: "Bad Request",
      statusCode: 400,
    });

    expect(error).toMatchObject({
      status: 400,
      code: null,
      message: "Owner already initialized",
    });
  });

  it("preserves operation-specific error codes", () => {
    const error = toApiError(401, {
      code: "OTP_INVALID",
      message: "Code invalid, expired or used",
    });

    expect(error.status).toBe(401);
    expect(error.code).toBe("OTP_INVALID");
  });

  it("handles rate limiting", () => {
    const error = toApiError(429, {
      code: "RATE_LIMIT",
      message: "Try again later",
    });

    expect(error).toMatchObject({
      status: 429,
      code: "RATE_LIMIT",
    });
  });

  it("supports JSON string errors", () => {
    const error = toApiError(
      503,
      "Owner bootstrap required",
    );

    expect(error.message).toBe("Owner bootstrap required");
  });

  it("does not expose HTML error pages", () => {
    const error = toApiError(
      502,
      "<!doctype html><html>proxy failed</html>",
    );

    expect(error.message).toBe(
      "The server could not complete the request.",
    );
  });

  it("uses safe fallbacks for empty responses", () => {
    const error = toApiError(500, null);

    expect(error.message).toBe(
      "The server could not complete the request.",
    );
  });
});