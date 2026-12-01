import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";

function rejectRequest(): never {
  throw new ApiError({
    status: 403,
    code: "CSRF_REJECTED",
    message: "Request origin is not allowed.",
  });
}

function getAllowedOrigin(): string {
  const configured = process.env.ADMIN_APP_ORIGIN;

  if (!configured) {
    throw new ApiError({
      status: 500,
      code: "CONFIGURATION_ERROR",
      message: "Application origin is not configured.",
    });
  }

  let url: URL;

  try {
    url = new URL(configured);
  } catch {
    throw new ApiError({
      status: 500,
      code: "CONFIGURATION_ERROR",
      message: "Invalid application origin configuration.",
    });
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.origin !== configured
  ) {
    throw new ApiError({
      status: 500,
      code: "CONFIGURATION_ERROR",
      message: "Invalid application origin configuration.",
    });
  }

  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  ) {
    throw new ApiError({
      status: 500,
      code: "CONFIGURATION_ERROR",
      message: "HTTPS is required for the application origin.",
    });
  }

  return url.origin;
}

/**
 * Applied to all state-changing authentication BFF routes.
 */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const requestedWith = request.headers.get("x-requested-with");
  const fetchSite = request.headers.get("sec-fetch-site");

  if (!origin || origin !== getAllowedOrigin()) {
    rejectRequest();
  }

  if (requestedWith !== "XMLHttpRequest") {
    rejectRequest();
  }

  if (fetchSite && fetchSite !== "same-origin") {
    rejectRequest();
  }
}