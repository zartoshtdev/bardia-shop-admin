"use client";

import {
  useRef,
  useState,
} from "react";

import {
  ImageIcon,
  X,
} from "lucide-react";

type Props = {
  title: string;

  images: string[];
};

export function ProductDetailGallery({
  title,
  images,
}: Props) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [selected, setSelected] =
    useState<string | null>(null);

  const [broken, setBroken] =
    useState<string[]>([]);

  function open(id: string) {
    setSelected(id);

    dialogRef.current?.showModal();
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <h2 className="text-base font-bold text-ink">
        {title}
      </h2>

      {images.length === 0 ? (
        <div className="flex min-h-32 items-center justify-center gap-3 rounded-xl bg-canvas text-sm text-muted">
          <ImageIcon
            aria-hidden="true"
            size={22}
          />

          تصویری ثبت نشده است.
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {images.map((id, index) => (
            <li
              key={id}
              className="min-w-0"
            >
              <button
                type="button"
                onClick={() => open(id)}
                aria-label={`نمایش بزرگ تصویر ${index + 1} از ${title}`}
                className="group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
              >
                {broken.includes(id) ? (
                  <ImageIcon
                    size={32}
                    className="text-muted"
                    aria-hidden="true"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/media/${encodeURIComponent(
                      id,
                    )}`}
                    alt={`تصویر ${index + 1}`}
                    onError={() =>
                      setBroken((previous) => [
                        ...previous,
                        id,
                      ])
                    }
                    className="size-full object-contain transition-transform group-hover:scale-105"
                  />
                )}

                {index === 0 && (
                  <span className="absolute bottom-2 right-2 rounded-lg bg-brand px-2 py-1 text-xs font-bold text-white">
                    تصویر اصلی
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        aria-label="پیش‌نمایش تصویر محصول"
        onClose={() => setSelected(null)}
        className="m-auto w-[min(94vw,900px)] rounded-2xl bg-surface p-4 shadow-xl backdrop:bg-black/70"
      >
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            aria-label="بستن پیش‌نمایش"
            onClick={() =>
              dialogRef.current?.close()
            }
            className="flex size-11 items-center justify-center rounded-xl border border-border"
          >
            <X
              size={20}
              aria-hidden="true"
            />
          </button>
        </div>

        {selected &&
          !broken.includes(selected) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/media/${encodeURIComponent(
                selected,
              )}`}
              alt="نمایش بزرگ تصویر"
              onError={() =>
                setBroken((previous) => [
                  ...previous,
                  selected,
                ])
              }
              className="mx-auto max-h-[75vh] w-full object-contain"
            />
          )}

        {selected &&
          broken.includes(selected) && (
            <p className="py-12 text-center text-sm text-muted">
              تصویر در دسترس نیست.
            </p>
          )}
      </dialog>
    </section>
  );
}