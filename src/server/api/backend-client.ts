import "server-only";

import axios from "axios";

import { ApiError, toApiError } from "@/shared/lib/api/api-error";

import { getBackendOrigin } from "@/server/config/backend-env";

/**
 * Supported HTTP methods.
 */
export type BackendHttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Options for requests from Next.js Server to NestJS.
 */
export type BackendRequestOptions = {
  method?: BackendHttpMethod;

  json?: unknown;

  /**
   * Opaque administrator access token.
   * Never store this token in a global Axios instance.
   */
  bearerToken?: string;

  /** Validated idempotency key for asynchronous job creation. */
  idempotencyKey?: string;

  timeoutMs?: number;
};

/**
 * Validate backend API paths.
 *
 * Only paths starting with /api/ are allowed.
 * External URLs and unsafe path formats are rejected.
 */
function resolveBackendUrl(origin: string, path: string): string {
  if (!path.startsWith("/api/") || path.includes("\\") || path.includes("#")) {
    throw new TypeError("Backend API path must start with /api/.");
  }

  const url = new URL(path, origin);

  if (url.origin !== origin || !url.pathname.startsWith("/api/")) {
    throw new TypeError("Backend request must remain on the configured backend origin.");
  }

  return url.toString();
}

/**
 * Read the response Content-Type safely.
 *
 * Axios headers may contain values other than strings.
 */
function getContentType(headers: Record<string, unknown>): string {
  const value = headers["content-type"];

  return typeof value === "string" ? value.toLowerCase() : "";
}

/**
 * Send a request from the Next.js server
 * to the NestJS backend.
 *
 * Architecture:
 *
 * Browser
 *   -> Next.js Route Handler
 *   -> backendRequest()
 *   -> NestJS REST API
 *
 * This function must only be used in server-side code.
 */
export async function backendRequest<T>(
  path: string,
  options: BackendRequestOptions = {},
): Promise<T> {
  const origin = getBackendOrigin();

  const url = resolveBackendUrl(origin, path);

  const { method = "GET", json, bearerToken, idempotencyKey, timeoutMs = 15_000 } = options;

  /**
   * Validate timeout configuration.
   */
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 120_000) {
    throw new RangeError("timeoutMs must be between 1 and 120000.");
  }

  /**
   * GET requests must not include a JSON body.
   */
  if (method === "GET" && json !== undefined) {
    throw new TypeError("GET requests must not include a JSON body.");
  }

  /**
   * Prepare request headers.
   */
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }

  if (idempotencyKey !== undefined) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        idempotencyKey,
      )
    ) {
      throw new TypeError("Invalid Idempotency-Key.");
    }
    headers["Idempotency-Key"] = idempotencyKey;
  }

  /**
   * Send the request.
   */
  let response;

  try {
    response = await axios.request<unknown>({
      url,

      method,

      headers,

      data: json,

      timeout: timeoutMs,

      /**
       * Never automatically forward requests
       * or administrator tokens through redirects.
       */
      maxRedirects: 0,

      /**
       * Do not use an implicit environment proxy
       * for administrator requests.
       */
      proxy: false,

      /**
       * Handle HTTP errors ourselves so that
       * different backend error formats can
       * be normalized consistently.
       */
      validateStatus: () => true,
    });
  } catch (error: unknown) {
    /**
     * Preserve normalized errors.
     */
    if (error instanceof ApiError) {
      throw error;
    }

    /**
     * Handle Axios transport errors.
     */
    if (axios.isAxiosError(error)) {
      const isTimeout = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";

      throw new ApiError({
        status: null,
        code: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
        message: isTimeout ? "Backend request timed out." : "Backend unavailable.",
      });
    }

    /**
     * Unknown transport failure.
     * Do not expose internal exception details.
     */
    throw new ApiError({
      status: null,
      code: "NETWORK_ERROR",
      message: "Backend unavailable.",
    });
  }

  /**
   * Safely inspect response headers.
   */
  const contentType = getContentType(response.headers);

  /**
   * Handle unsuccessful HTTP responses.
   */
  if (response.status < 200 || response.status >= 300) {
    /**
     * Do not expose an HTML error page
     * as an API error message.
     */
    const errorPayload = contentType.includes("text/html") ? null : response.data;

    throw toApiError(response.status, errorPayload);
  }

  /**
   * Reject unexpected HTML responses.
   *
   * This may happen when a reverse proxy
   * returns an HTML page instead of API data.
   */
  if (contentType.includes("text/html")) {
    throw new ApiError({
      status: response.status,
      code: "INVALID_RESPONSE",
      message: "Unexpected server response format.",
    });
  }

  /**
   * Successful response.
   *
   * Feature-specific services are responsible
   * for validating response schemas with Zod.
   */
  return response.data as T;
}
