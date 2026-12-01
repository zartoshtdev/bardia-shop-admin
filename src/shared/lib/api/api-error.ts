export type ApiErrorDetails = {
  status: number | null;
  code?: string | null;
  message?: string;
  field?: string | null;
};

/**
 * A normalized HTTP/transport error.
 * Feature-specific UI decides how to react.
 */
export class ApiError extends Error {
  readonly status: number | null;
  readonly code: string | null;
  readonly field: string | null;

  constructor(details: ApiErrorDetails) {
    super(details.message ?? "Request failed. Please try again.");

    this.name = "ApiError";
    this.status = details.status;
    this.code = details.code ?? null;
    this.field = details.field ?? null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function safeMessage(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const message = value.trim();

  if (
    !message ||
    message.length > 500 ||
    /^\s*(?:<!doctype|<html)/i.test(message)
  ) {
    return null;
  }

  return message;
}

/**
 * Normalize backend errors.
 *
 * Supports:
 * - Coded errors: { code, message, field }
 * - NestJS errors: { message, error, statusCode }
 * - JSON string errors
 * - Empty or unexpected responses
 */
export function toApiError(
  status: number,
  payload: unknown,
): ApiError {
  const data = isRecord(payload) ? payload : null;

  const code =
    data && typeof data.code === "string"
      ? data.code
      : null;

  const field =
    data && typeof data.field === "string"
      ? data.field
      : null;

  const message =
    safeMessage(data?.message) ??
    safeMessage(payload) ??
    (status >= 500
      ? "The server could not complete the request."
      : "Request failed. Please try again.");

  return new ApiError({
    status,
    code,
    field,
    message,
  });
}