import { ApiError } from "@/shared/lib/api/api-error";

import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import {
  mediaUploadInputSchema,
} from "@/features/products/schemas/media-schema";

import {
  uploadMediaToBackend,
} from "@/features/products/server/media-service";

const MAX_MEDIA_REQUEST_BYTES =
  7 * 1024 * 1024;

async function readMediaBody(
  request: Request,
): Promise<unknown> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw new ApiError({
      status: 415,
      code: "INVALID_CONTENT_TYPE",
      message:
        "درخواست آپلود باید JSON باشد.",
    });
  }

  const declaredLength = request.headers.get(
    "content-length",
  );

  if (declaredLength !== null) {
    const size = Number(declaredLength);

    if (
      !Number.isSafeInteger(size) ||
      size < 0
    ) {
      throw new ApiError({
        status: 400,
        code: "INVALID_REQUEST",
        message:
          "اندازه درخواست معتبر نیست.",
      });
    }

    if (size > MAX_MEDIA_REQUEST_BYTES) {
      throw new ApiError({
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message:
          "حجم تصویر بیش از حد مجاز است.",
      });
    }
  }

  if (!request.body) {
    throw new ApiError({
      status: 400,
      code: "INVALID_REQUEST",
      message:
        "اطلاعات تصویر ارسال نشده است.",
    });
  }

  const reader = request.body.getReader();

  const chunks: Uint8Array[] = [];

  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } =
        await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (
        totalBytes > MAX_MEDIA_REQUEST_BYTES
      ) {
        throw new ApiError({
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
          message:
            "حجم تصویر بیش از حد مجاز است.",
        });
      }

      chunks.push(value);
    }
  } finally {
    await reader
      .cancel()
      .catch(() => undefined);

    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);

  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);

    offset += chunk.byteLength;
  }

  try {
    const content = new TextDecoder(
      "utf-8",
      { fatal: true },
    ).decode(bytes);

    return JSON.parse(content) as unknown;
  } catch {
    throw new ApiError({
      status: 400,
      code: "INVALID_REQUEST",
      message:
        "ساختار اطلاعات تصویر معتبر نیست.",
    });
  }
}

export async function POST(request: Request) {
  try {
    assertAdminMutationRequest(request);

    const bearerToken =
      await requireAdminToken();

    const body =
      await readMediaBody(request);

    const input =
      mediaUploadInputSchema.parse(body);

    const uploaded = await uploadMediaToBackend(
      bearerToken,
      input,
    );

    return adminJson(uploaded, 201);
  } catch (error) {
    return adminRouteError(error);
  }
}