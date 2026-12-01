"use client";

import { useEffect, useId, useState, type ChangeEvent } from "react";

import { ImagePlus, X } from "lucide-react";

import {
  MEDIA_MAX_FILE_BYTES,
  MEDIA_MIN_FILE_BYTES,
  mediaMimeSchema,
} from "@/features/products/schemas/media-schema";

type Props = {
  imageLabel?: string;
  helpText?: string;
  file: File | null;
  mediaId: string;
  disabled: boolean;
  onSelect: (file: File) => void;
  onRemove: () => void;
};

export function GenerationCoverPicker({
  imageLabel = "تصویر شاخص",
  helpText,
  file,
  mediaId,
  disabled,
  onSelect,
  onRemove,
}: Props) {
  const inputId = useId();

  const [localUrl, setLocalUrl] = useState<string | null>(null);

  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setLocalUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setLocalUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const selected = Boolean(file || mediaId);

  const preview = file ? localUrl : mediaId ? `/api/media/${encodeURIComponent(mediaId)}` : null;

  function select(event: ChangeEvent<HTMLInputElement>) {
    const next = event.currentTarget.files?.[0];

    event.currentTarget.value = "";

    if (!next || disabled) return;

    if (!mediaMimeSchema.safeParse(next.type).success) {
      setError(`فرمت ${imageLabel} باید PNG، JPEG یا WebP باشد.`);
      return;
    }

    if (next.size < MEDIA_MIN_FILE_BYTES || next.size > MEDIA_MAX_FILE_BYTES) {
      setError(`حجم ${imageLabel} باید بین ۲۴ بایت و ۵ مگابایت باشد.`);
      return;
    }

    setError("");
    onSelect(next);
  }

  function remove() {
    if (disabled) return;

    setError("");
    onRemove();
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-3 [overflow-wrap:anywhere]" dir="rtl">
      <div
        className="
          relative flex aspect-[16/9] min-h-40 w-full min-w-0 max-w-full sm:min-h-48
          items-center justify-center overflow-hidden
          rounded-2xl border-2 border-dashed
          border-border bg-canvas
        "
      >
        {preview ? (
          // The local blob URL is only a preview.
          // Upload is deliberately deferred.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={`پیش‌نمایش ${imageLabel}`}
            src={preview}
            className="h-full w-full object-contain"
            onError={() => {
              setError(
                file
                  ? "این فایل تصویر قابل نمایش نیست؛ لطفاً تصویر دیگری انتخاب کنید."
                  : "نمایش تصویر ذخیره‌شده ممکن نیست؛ در صورت نیاز تصویر را جایگزین کنید.",
              );
            }}
          />
        ) : (
          <div
            className="
              mx-auto flex w-full min-w-0 max-w-full
              flex-col items-center justify-center gap-3
              px-3 py-5 text-center text-sm leading-7
              text-muted sm:p-6
            "
          >
            <ImagePlus className="h-10 w-10" aria-hidden="true" />

            <span className="mx-auto block w-full min-w-0 max-w-full text-center leading-7 [overflow-wrap:normal] break-normal">
              {imageLabel === "تصویر شاخص"
                ? "هنوز تصویر شاخصی انتخاب نشده است."
                : `هنوز ${imageLabel} انتخاب نشده است.`}
            </span>
          </div>
        )}

        {selected && (
          <button
            type="button"
            aria-label={`حذف ${imageLabel}`}
            title={`حذف ${imageLabel}`}
            onClick={remove}
            disabled={disabled}
            className="
              absolute left-3 top-3 z-10
              inline-flex min-h-10 min-w-10
              items-center justify-center
              rounded-full bg-red-600 text-white
              shadow-sm transition hover:bg-red-700
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-red-600
              cursor-pointer disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-3 sm:justify-start">
        <label
          htmlFor={inputId}
          className={`
            inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-2 text-center
            rounded-xl border border-border
            px-3 py-2 text-sm font-semibold leading-6 sm:px-4
            ${
              disabled
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer hover:border-brand hover:text-brand"
            }
          `}
        >
          <ImagePlus className="h-5 w-5" aria-hidden="true" />

          {selected ? `جایگزینی ${imageLabel}` : `بارگذاری ${imageLabel}`}
        </label>

        <input
          id={inputId}
          aria-label={`انتخاب ${imageLabel}`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled}
          onChange={select}
          className="sr-only"
        />

        {file && (
          <span
            className="max-w-full min-w-0 break-all text-center text-xs leading-6 text-muted"
            title={file.name}
          >
            {file.name}
          </span>
        )}
      </div>

      <p className="min-w-0 max-w-full text-center text-xs leading-7 text-muted [overflow-wrap:anywhere] sm:text-right">
        {helpText ?? (
          <>
            فقط یک تصویر شاخص قابل انتخاب است. انتخاب عکس جدید، عکس قبلی را جایگزین می‌کند. تصویر تا
            زمان ثبت درخواست تولید فقط پیش‌نمایش می‌شود و به سرور ارسال نخواهد شد.
          </>
        )}
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
