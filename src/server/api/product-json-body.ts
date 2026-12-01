import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";

const MAX_BYTES = 8 * 1024 * 1024;

function bodyError(
  status: number,
  code: string,
  message: string,
): ApiError {
  return new ApiError({
    status,
    code,
    message,
  });
}

export async function readProductJsonBody(
  request: Request,
): Promise<unknown> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw bodyError(
      415,
      "INVALID_CONTENT_TYPE",
      "درخواست باید JSON باشد.",
    );
  }

  const length = request.headers.get(
    "content-length",
  );

  if (length !== null) {
    if (
      !/^\d+$/.test(length) ||
      !Number.isSafeInteger(Number(length))
    ) {
      throw bodyError(
        400,
        "INVALID_REQUEST",
        "حجم درخواست معتبر نیست.",
      );
    }

    if (Number(length) > MAX_BYTES) {
      throw bodyError(
        413,
        "PAYLOAD_TOO_LARGE",
        "حجم اطلاعات محصول بیش از حد مجاز است.",
      );
    }
  }

  if (!request.body) {
    throw bodyError(
      400,
      "INVALID_REQUEST",
      "اطلاعاتی ارسال نشده است.",
    );
  }

  const reader = request.body.getReader();

  const chunks: Uint8Array[] = [];

  let size = 0;

  try {
    while (true) {
      const result = await reader.read();

      if (result.done) {
        break;
      }

      size += result.value.byteLength;

      if (size > MAX_BYTES) {
        throw bodyError(
          413,
          "PAYLOAD_TOO_LARGE",
          "حجم اطلاعات محصول بیش از حد مجاز است.",
        );
      }

      chunks.push(result.value);
    }
  } finally {
    await reader
      .cancel()
      .catch(() => undefined);

    reader.releaseLock();
  }

  const data = new Uint8Array(size);

  let offset = 0;

  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder(
      "utf-8",
      { fatal: true },
    ).decode(data);

    return JSON.parse(text) as unknown;
  } catch {
    throw bodyError(
      400,
      "INVALID_REQUEST",
      "JSON ارسالی معتبر نیست.",
    );
  }
}