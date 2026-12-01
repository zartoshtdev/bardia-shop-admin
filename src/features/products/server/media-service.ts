import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  backendRequest,
} from "@/server/api/backend-client";

import {
  mediaUploadInputSchema,
  mediaUploadResponseSchema,
  type MediaUploadInput,
  type MediaUploadResponse,
} from "../schemas/media-schema";

export async function uploadMediaToBackend(
  bearerToken: string,
  input: MediaUploadInput,
): Promise<MediaUploadResponse> {
  const payload =
    mediaUploadInputSchema.parse(input);

  const response = await backendRequest<unknown>(
    "/api/media",
    {
      method: "POST",
      bearerToken,
      json: payload,
      timeoutMs: 60_000,
    },
  );

  const parsed =
    mediaUploadResponseSchema.safeParse(response);

  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
      message:
        "ساختار پاسخ آپلود تصویر معتبر نیست.",
    });
  }

  return parsed.data;
}