import "server-only";

/**
 * Resolve the configured backend origin.
 *
 * This value must never be exposed
 * through NEXT_PUBLIC_* environment variables.
 */
export function getBackendOrigin(): string {
  const raw = process.env.BACKEND_ORIGIN;

  if (!raw) {
    throw new Error(
      "BACKEND_ORIGIN environment variable is required.",
    );
  }

  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    throw new Error(
      "BACKEND_ORIGIN must be an absolute HTTP(S) origin.",
    );
  }

  if (
    (url.protocol !== "http:" &&
      url.protocol !== "https:") ||
    url.username !== "" ||
    url.password !== "" ||
    url.pathname !== "/" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error(
      "BACKEND_ORIGIN must be an HTTP(S) origin without credentials or paths.",
    );
  }

  const isLoopback = [
    "localhost",
    "127.0.0.1",
    "[::1]",
  ].includes(url.hostname);

  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    !isLoopback
  ) {
    throw new Error(
      "BACKEND_ORIGIN must use HTTPS outside loopback in production.",
    );
  }

  return url.origin;
}