import { ApiError } from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

import {
  MEDIA_MAX_FILE_BYTES,
  MEDIA_MIN_FILE_BYTES,
  mediaMimeSchema,
  mediaUploadResponseSchema,
  type MediaUploadResponse,
} from "../schemas/media-schema";

export class MediaValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaValidationError";
  }
}

function readImageDimensions(
  file: File,
): Promise<{
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);

    const image = new Image();

    image.onload = () => {
      const dimensions = {
        width: image.naturalWidth,
        height: image.naturalHeight,
      };

      URL.revokeObjectURL(url);

      resolve(dimensions);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);

      reject(
        new MediaValidationError(
          "فایل انتخاب‌شده تصویر معتبر و قابل خواندن نیست.",
        ),
      );
    };

    image.src = url;
  });
}

export async function validateProductImage(
  file: File,
): Promise<void> {
  const mime =
    mediaMimeSchema.safeParse(file.type);

  if (!mime.success) {
    throw new MediaValidationError(
      "فقط تصاویر JPEG، PNG و WebP مجاز هستند.",
    );
  }

  if (
    file.size < MEDIA_MIN_FILE_BYTES ||
    file.size > MEDIA_MAX_FILE_BYTES
  ) {
    throw new MediaValidationError(
      "حجم هر تصویر باید حداکثر ۵ مگابایت باشد.",
    );
  }

  const dimensions =
    await readImageDimensions(file);

  if (
    dimensions.width > 8000 ||
    dimensions.height > 8000 ||
    dimensions.width * dimensions.height >
      25_000_000
  ) {
    throw new MediaValidationError(
      "ابعاد تصویر از محدودیت مجاز بیشتر است.",
    );
  }
}

function fileToBase64(
  file: File,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(
          new MediaValidationError(
            "خواندن فایل تصویر ممکن نشد.",
          ),
        );
        return;
      }

      const separator =
        reader.result.indexOf(",");

      if (separator === -1) {
        reject(
          new MediaValidationError(
            "ساختار تصویر معتبر نیست.",
          ),
        );
        return;
      }

      resolve(
        reader.result.slice(separator + 1),
      );
    };

    reader.onerror = () => {
      reject(
        new MediaValidationError(
          "خواندن فایل تصویر ناموفق بود.",
        ),
      );
    };

    reader.readAsDataURL(file);
  });
}

export async function uploadProductImage(
  file: File,
): Promise<MediaUploadResponse> {
  await validateProductImage(file);

  const base64 =
    await fileToBase64(file);

  const response = await browserApi<unknown>(
    "/api/admin/media",
    {
      method: "POST",
      json: {
        mime: file.type,
        base64,
      },
      timeoutMs: 90_000,
    },
  );

  const parsed =
    mediaUploadResponseSchema.safeParse(response);

  if (!parsed.success) {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message:
        "پاسخ آپلود تصویر معتبر نیست.",
    });
  }

  return parsed.data;
}