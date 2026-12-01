import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";

const MAX_JSON_BYTES = 8_192;

function invalidBody(status: number, message: string): ApiError {
  return new ApiError({
    status,
    code: "INVALID_REQUEST",
    message,
  });
}

export async function readJsonBody(request: Request, maxBytes = MAX_JSON_BYTES): Promise<unknown> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 32_768) {
    throw new RangeError("Invalid maximum JSON body size.");
  }
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();

  if (contentType !== "application/json") {
    throw invalidBody(415, "Content-Type must be application/json.");
  }

  const contentLength = request.headers.get("content-length");

  if (contentLength && Number.isFinite(Number(contentLength)) && Number(contentLength) > maxBytes) {
    throw invalidBody(413, "Request body is too large.");
  }

  if (!request.body) {
    throw invalidBody(400, "Request body is required.");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];

  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {
        await reader.cancel();

        throw invalidBody(413, "Request body is too large.");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder("utf-8", {
      fatal: true,
    }).decode(bytes);

    return JSON.parse(text) as unknown;
  } catch {
    throw invalidBody(400, "Invalid JSON request body.");
  }
}
