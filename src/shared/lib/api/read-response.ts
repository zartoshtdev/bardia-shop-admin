import { ApiError, toApiError } from "./api-error";

/**
 * Read an HTTP response body once.
 *
 * Supports JSON, text, empty responses,
 * and malformed error responses.
 */
export async function readResponseBody(
  response: Response,
): Promise<unknown> {
  const text = await response.text();

  if (!text.trim()) {
    return null;
  }

  const contentType =
    response.headers.get("content-type")?.toLowerCase() ?? "";

  const looksJson = /^[\[{\"]/.test(text.trimStart());

  if (contentType.includes("json") || looksJson) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      if (response.ok && contentType.includes("json")) {
        throw new ApiError({
          status: response.status,
          code: "INVALID_RESPONSE",
          message: "Unexpected server response format.",
        });
      }

      return text;
    }
  }

  return text;
}

/**
 * Return a successful API response,
 * or throw a normalized ApiError.
 */
export async function unwrapApiResponse<T>(
  response: Response,
): Promise<T> {
  const body = await readResponseBody(response);

  if (!response.ok) {
    throw toApiError(response.status, body);
  }

  const contentType =
    response.headers.get("content-type")?.toLowerCase() ?? "";

  if (
    body !== null &&
    typeof body === "string" &&
    contentType.includes("text/html")
  ) {
    throw new ApiError({
      status: response.status,
      code: "INVALID_RESPONSE",
      message: "Unexpected server response format.",
    });
  }

  return body as T;
}