import { ApiError } from "./api-error";
import { unwrapApiResponse } from "./read-response";

type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE";

type RequestBody =
  | {
      json?: unknown;
      body?: never;
    }
  | {
      json?: never;
      body?: BodyInit | null;
    };

export type BrowserApiOptions = RequestBody & {
  method?: HttpMethod;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
};

/**
 * Browser -> Next.js BFF.
 *
 * Only same-origin /api/ routes are allowed.
 * Administrator Bearer tokens must never be sent here.
 */
export async function browserApi<T>(
  path: string,
  options: BrowserApiOptions = {},
): Promise<T> {
  if (
    !path.startsWith("/api/") ||
    path.includes("\\") ||
    path.includes("#")
  ) {
    throw new TypeError(
      "Browser API paths must be same-origin /api/ routes.",
    );
  }

  const resolved = new URL(
    path,
    "http://bff.invalid",
  );

  if (
    resolved.origin !== "http://bff.invalid" ||
    !resolved.pathname.startsWith("/api/")
  ) {
    throw new TypeError(
      "Browser API paths must be same-origin /api/ routes.",
    );
  }

  const {
    method = "GET",
    headers: inputHeaders,
    signal,
    timeoutMs = 15_000,
  } = options;

  const hasJson = Object.prototype.hasOwnProperty.call(
    options,
    "json",
  );

  const json =
    "json" in options ? options.json : undefined;

  const body =
    "body" in options ? options.body : undefined;

  if (
    method === "GET" &&
    (hasJson || body != null)
  ) {
    throw new TypeError(
      "GET requests must not include a body.",
    );
  }

  if (
    !Number.isFinite(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > 120_000
  ) {
    throw new RangeError(
      "timeoutMs must be between 1 and 120000.",
    );
  }

  const headers = new Headers(inputHeaders);

  if (headers.has("Authorization")) {
    throw new TypeError(
      "Admin bearer tokens must never be sent from the browser.",
    );
  }

  headers.set("Accept", "application/json");
  headers.set("X-Requested-With", "XMLHttpRequest");

  if (hasJson) {
    headers.set("Content-Type", "application/json");
  }

  const serializedBody = hasJson
    ? JSON.stringify(json)
    : (body ?? undefined);

  const timeoutSignal = AbortSignal.timeout(timeoutMs);

  const requestSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  try {
    const response = await fetch(path, {
      method,
      headers,
      body: serializedBody,
      signal: requestSignal,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "manual",
    });

    return await unwrapApiResponse<T>(response);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (signal?.aborted) {
      throw new ApiError({
        status: null,
        code: "ABORTED",
        message: "Request cancelled.",
      });
    }

    if (timeoutSignal.aborted) {
      throw new ApiError({
        status: null,
        code: "TIMEOUT",
        message: "Request timed out.",
      });
    }

    throw new ApiError({
      status: null,
      code: "NETWORK_ERROR",
      message: "Network unavailable.",
    });
  }
}