"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Eye,
  ImageIcon,
  Plus,
  Star,
  X,
} from "lucide-react";

import {
  MEDIA_MAX_FILE_BYTES,
  MEDIA_MAX_IMAGES,
  MEDIA_MIN_FILE_BYTES,
  mediaMimeSchema,
} from "../schemas/media-schema";

import type {
  ProductGalleryImage,
} from "../shared/lib/product-form-mapper";

type ProductImagesFieldProps = {
  images: ProductGalleryImage[];
  onChange: (
    images: ProductGalleryImage[],
  ) => void;
  disabled?: boolean;
  title?: string;
};

function getImageUrl(
  image: ProductGalleryImage,
): string {
  if (image.kind === "local") {
    return image.previewUrl;
  }

  return `/api/media/${encodeURIComponent(
    image.id,
  )}`;
}

function getImageStatus(
  image: ProductGalleryImage,
): string {
  if (image.kind === "stored") {
    return "تصویر ذخیره‌شده";
  }

  switch (image.uploadStatus) {
    case "pending":
      return "آماده آپلود";

    case "uploading":
      return "در حال آپلود...";

    case "uploaded":
      return "آپلود شده";

    case "error":
      return "آپلود ناموفق";
  }
}

function getFileIdentity(
  file: File,
): string {
  return [
    file.name,
    file.size,
    file.lastModified,
  ].join(":");
}

export function ProductImagesField({
  images,
  onChange,
  disabled = false,
  title = "تصاویر محصول",
}: ProductImagesFieldProps) {
  const inputRef =
    useRef<HTMLInputElement>(null);

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const ownedUrls =
    useRef<Set<string>>(new Set());

  const [previewKey, setPreviewKey] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState<string | null>(null);

  const previewImage = images.find(
    (image) =>
      image.clientKey === previewKey,
  );

  /*
   * Release object URLs belonging to
   * images removed from the gallery.
   */

  useEffect(() => {
    const activeUrls = new Set(
      images
        .filter(
          (image) => image.kind === "local",
        )
        .map(
          (image) => image.previewUrl,
        ),
    );

    for (const url of ownedUrls.current) {
      if (!activeUrls.has(url)) {
        URL.revokeObjectURL(url);
        ownedUrls.current.delete(url);
      }
    }
  }, [images]);

  /*
   * Release remaining previews
   * when leaving the page.
   */

  useEffect(() => {
    const urls = ownedUrls.current;

    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }

      urls.clear();
    };
  }, []);

  /*
   * Native dialog provides keyboard Escape
   * and modal focus behavior.
   */

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (previewImage && !dialog.open) {
      dialog.showModal();
    } else if (
      !previewImage &&
      dialog.open
    ) {
      dialog.close();
    }
  }, [previewImage]);

  function addImages(
    files: FileList | null,
  ) {
    if (!files || disabled) {
      return;
    }

    const selected = Array.from(files);

    const remaining =
      MEDIA_MAX_IMAGES - images.length;

    if (remaining <= 0) {
      setMessage(
        "حداکثر ۲۰ تصویر برای این گالری مجاز است.",
      );
      return;
    }

    const existing = new Set(
      images
        .filter(
          (image) => image.kind === "local",
        )
        .map((image) =>
          getFileIdentity(image.file),
        ),
    );

    const additions: ProductGalleryImage[] = [];

    const errors: string[] = [];

    for (const file of selected) {
      if (additions.length >= remaining) {
        errors.push(
          "ظرفیت گالری تکمیل شده است.",
        );
        break;
      }

      if (
        !mediaMimeSchema.safeParse(
          file.type,
        ).success
      ) {
        errors.push(
          `فرمت «${file.name}» مجاز نیست.`,
        );
        continue;
      }

      if (
        file.size < MEDIA_MIN_FILE_BYTES ||
        file.size > MEDIA_MAX_FILE_BYTES
      ) {
        errors.push(
          `حجم «${file.name}» باید حداکثر ۵ مگابایت باشد.`,
        );
        continue;
      }

      const identity =
        getFileIdentity(file);

      if (existing.has(identity)) {
        errors.push(
          `تصویر «${file.name}» قبلاً انتخاب شده است.`,
        );
        continue;
      }

      existing.add(identity);

      const previewUrl =
        URL.createObjectURL(file);

      ownedUrls.current.add(previewUrl);

      additions.push({
        kind: "local",
        clientKey: crypto.randomUUID(),
        file,
        previewUrl,
        uploadedId: null,
        uploadStatus: "pending",
        error: null,
      });
    }

    if (additions.length > 0) {
      onChange([
        ...images,
        ...additions,
      ]);
    }

    setMessage(
      errors.length > 0
        ? errors.join(" ")
        : null,
    );
  }

  function removeImage(
    clientKey: string,
  ) {
    if (disabled) return;

    if (previewKey === clientKey) {
      setPreviewKey(null);
    }

    onChange(
      images.filter(
        (image) =>
          image.clientKey !== clientKey,
      ),
    );
  }

  function makePrimary(
    index: number,
  ) {
    if (disabled || index === 0) {
      return;
    }

    const next = [...images];

    const [selected] =
      next.splice(index, 1);

    next.unshift(selected);

    onChange(next);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-ink">
            {title}
          </h3>

          <p className="mt-2 text-xs leading-6 text-muted">
            {images.length} از {MEDIA_MAX_IMAGES} تصویر
            انتخاب شده است.
          </p>
        </div>

        <button
          type="button"
          disabled={
            disabled ||
            images.length >= MEDIA_MAX_IMAGES
          }
          onClick={() =>
            inputRef.current?.click()
          }
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
        >
          <Plus
            size={18}
            aria-hidden="true"
          />

          افزودن تصویر
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled}
          className="sr-only"
          aria-label={`انتخاب ${title}`}
          onChange={(event) => {
            addImages(event.target.files);

            event.target.value = "";
          }}
        />
      </div>

      {message && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-800"
        >
          {message}
        </p>
      )}

      {images.length === 0 ? (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-canvas p-6 text-center">
          <ImageIcon
            size={32}
            className="text-muted"
            aria-hidden="true"
          />

          <p className="text-sm font-medium text-ink">
            هنوز تصویری انتخاب نشده است.
          </p>

          <p className="max-w-md text-xs leading-6 text-muted">
            تصاویر JPEG، PNG و WebP تا حجم
            ۵ مگابایت پذیرفته می‌شوند.
            پیش‌نمایش قبل از آپلود نمایش داده می‌شود.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {images.map((image, index) => (
            <li
              key={image.clientKey}
              className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface"
            >
              <div className="relative aspect-square overflow-hidden bg-canvas">
                <ImageIcon
                  size={28}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-muted/40"
                  aria-hidden="true"
                />

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getImageUrl(image)}
                  alt={`تصویر ${index + 1}`}
                  className="relative size-full object-contain"
                />

                {/* Remove button: top-left */}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    removeImage(
                      image.clientKey,
                    )
                  }
                  aria-label={`حذف تصویر ${index + 1}`}
                  title="حذف تصویر از فرم"
                  className="absolute left-2 top-2 z-10 flex size-11 items-center justify-center rounded-xl border border-border bg-white/95 text-red-700 shadow-sm transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
                >
                  <X
                    size={20}
                    aria-hidden="true"
                  />
                </button>

                {index === 0 && (
                  <span className="absolute bottom-2 right-2 rounded-lg bg-brand px-2 py-1 text-xs font-bold text-white">
                    تصویر اصلی
                  </span>
                )}
              </div>

              <div className="space-y-3 p-3">
                <p className="truncate text-xs font-medium text-ink">
                  {image.kind === "local"
                    ? image.file.name
                    : `تصویر ${index + 1}`}
                </p>

                <p
                  className="text-xs text-muted"
                  aria-live="polite"
                >
                  {getImageStatus(image)}
                </p>

                {image.kind === "local" &&
                  image.error && (
                    <p className="text-xs leading-5 text-red-700">
                      {image.error}
                    </p>
                  )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewKey(
                        image.clientKey,
                      )
                    }
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-border text-xs text-ink hover:bg-canvas"
                  >
                    <Eye
                      size={15}
                      aria-hidden="true"
                    />

                    نمایش
                  </button>

                  <button
                    type="button"
                    disabled={
                      disabled ||
                      index === 0
                    }
                    onClick={() =>
                      makePrimary(index)
                    }
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-border text-xs text-ink hover:bg-canvas disabled:opacity-40"
                  >
                    <Star
                      size={15}
                      aria-hidden="true"
                    />

                    اصلی
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs leading-7 text-muted">
        اولین تصویر، تصویر اصلی است.
        تصاویر تازه فقط هنگام ذخیره محصول
        آپلود می‌شوند. حذف تصویر ذخیره‌شده
        از فرم به معنی حذف فیزیکی فایل از سرور نیست.
      </p>

      <dialog
        ref={dialogRef}
        onClose={() =>
          setPreviewKey(null)
        }
        aria-label="پیش‌نمایش بزرگ تصویر"
        className="m-auto max-h-[90vh] w-[min(94vw,800px)] rounded-2xl border border-border bg-surface p-4 shadow-xl backdrop:bg-black/70"
      >
        {previewImage && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  dialogRef.current?.close()
                }
                aria-label="بستن پیش‌نمایش"
                className="flex size-11 items-center justify-center rounded-xl border border-border text-ink hover:bg-canvas"
              >
                <X
                  size={20}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getImageUrl(
                previewImage,
              )}
              alt="نمایش بزرگ تصویر محصول"
              className="mx-auto max-h-[70vh] w-full object-contain"
            />
          </div>
        )}
      </dialog>
    </div>
  );
}