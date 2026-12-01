import { z } from "zod";

export const MEDIA_MAX_FILE_BYTES =
  5 * 1024 * 1024;

export const MEDIA_MIN_FILE_BYTES = 24;

export const MEDIA_MAX_IMAGES = 20;

export const MEDIA_MAX_BASE64_LENGTH =
  4 * Math.ceil(MEDIA_MAX_FILE_BYTES / 3);

export const mediaMimeSchema = z.enum([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type MediaMime = z.infer<
  typeof mediaMimeSchema
>;

export const mediaUploadInputSchema =
  z.strictObject({
    mime: mediaMimeSchema,

    base64: z
      .string()
      .min(32)
      .max(MEDIA_MAX_BASE64_LENGTH)
      .regex(
        /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/,
        "محتوای تصویر معتبر نیست.",
      ),
  });

export type MediaUploadInput = z.infer<
  typeof mediaUploadInputSchema
>;

export const mediaUploadResponseSchema =
  z.object({
    id: z.uuid(),

    mime: mediaMimeSchema,

    size: z
      .number()
      .int()
      .min(MEDIA_MIN_FILE_BYTES)
      .max(MEDIA_MAX_FILE_BYTES),

    url: z.string().startsWith("/api/media/"),
  });

export type MediaUploadResponse = z.infer<
  typeof mediaUploadResponseSchema
>;