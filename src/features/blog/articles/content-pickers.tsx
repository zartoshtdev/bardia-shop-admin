"use client";

import { useEffect, useRef, useState } from "react";
import { getProduct, getProducts } from "@/features/products/api/products-api";
import { readProductListFilters } from "@/features/products/shared/lib/product-query";
import {
  uploadGenerationCover,
  explainGenerationCoverUploadError,
} from "@/features/blog/operations/generation-cover-upload";
import { GenerationCoverPicker } from "@/features/blog/operations/generation-cover-picker";

const box =
  "min-h-12 min-w-0 w-full max-w-full rounded-xl border border-border bg-canvas px-4 py-3 text-base leading-7 text-ink sm:text-sm";

type Selection = { value: string; disabled?: boolean; onChange(id: string): void };

export function BlogProductPicker({ value, disabled, onChange }: Selection) {
  const [q, setQ] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Array<{ id: string; name: string }>>([]);
  const [pages, setPages] = useState(0);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const controllerRef = useRef<AbortController | null>(null);
  const searchId = useRef(0);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function search(term: string, nextPage: number) {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = ++searchId.current;
    setWorking(true);
    setError("");
    setItems([]);
    setSubmitted(term);
    setPage(nextPage);
    try {
      const defaults = readProductListFilters(new URLSearchParams());
      const result = await getProducts(
        {
          ...defaults,
          q: term,
          page: nextPage,
          limit: 20,
          sort: "newest",
          status: "published",
        },
        controller.signal,
      );
      if (controller.signal.aborted || searchId.current !== requestId) return;
      setPages(result.pages);
      setItems(
        result.items
          .filter((item) => (item as { status?: unknown }).status === "published")
          .map((item) => ({ id: item.id, name: item.name })),
      );
    } catch {
      if (!controller.signal.aborted && searchId.current === requestId) {
        setError("جست‌وجوی محصولات ناموفق بود.");
      }
    } finally {
      if (searchId.current === requestId) setWorking(false);
    }
  }

  async function select(id: string) {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = ++searchId.current;
    setWorking(true);
    setError("");
    try {
      const detail = await getProduct(id, controller.signal);
      if (controller.signal.aborted || searchId.current !== requestId) return;
      // Editorial references require publication, but NOT positive inventory.
      if ((detail as { status?: unknown }).status !== "published") {
        setError("فقط محصولات منتشرشده قابل انتخاب هستند.");
        return;
      }
      onChange(id);
    } catch {
      if (!controller.signal.aborted && searchId.current === requestId) {
        setError("بررسی وضعیت محصول ناموفق بود.");
      }
    } finally {
      if (searchId.current === requestId) setWorking(false);
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-3 rounded-2xl border border-border p-3 sm:p-4 [overflow-wrap:anywhere]">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
        <input
          aria-label="جست‌وجوی محصول"
          value={q}
          maxLength={200}
          disabled={disabled || working}
          onChange={(event) => setQ(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;

            event.preventDefault();
            event.stopPropagation();

            if (!disabled && !working) {
              void search(q.trim().slice(0, 200), 1);
            }
          }}
          className={box}
        />
        <button
          type="button"
          disabled={disabled || working}
          onClick={() => void search(q.trim().slice(0, 200), 1)}
          className="min-h-11 w-full shrink-0 rounded-xl border border-border bg-white px-5 py-2 text-sm font-semibold sm:w-auto"
        >
          جست‌وجو
        </button>
      </div>
      <p className="text-xs text-muted">محصولات منتشرشده، حتی با موجودی صفر، قابل انتخاب هستند.</p>
      {working && (
        <p role="status" className="text-xs">
          در حال بررسی...
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
      <div className="max-h-48 space-y-1 overflow-y-auto">
        {items.map((item) => (
          <button
            type="button"
            key={item.id}
            disabled={disabled || working}
            onClick={() => void select(item.id)}
            className="block w-full min-w-0 max-w-full break-words rounded-xl border border-border p-3 text-right text-sm leading-7 hover:bg-canvas [overflow-wrap:anywhere]"
          >
            {item.name}
            {item.id === value ? " ✓" : ""}
          </button>
        ))}
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            disabled={disabled || working || page < 2}
            onClick={() => void search(submitted, page - 1)}
          >
            قبلی
          </button>
          <span>
            {page} / {pages}
          </span>
          <button
            type="button"
            disabled={disabled || working || page >= pages}
            onClick={() => void search(submitted, page + 1)}
          >
            بعدی
          </button>
        </div>
      )}
      {value && (
        <button
          type="button"
          disabled={disabled}
          className="text-xs text-red-700"
          onClick={() => onChange("")}
        >
          حذف انتخاب
        </button>
      )}
    </div>
  );
}

export function BlogProductLabel({ id }: { id: string }) {
  const [name, setName] = useState("در حال دریافت نام محصول...");

  useEffect(() => {
    const controller = new AbortController();

    if (!id) {
      setName("محصول انتخاب نشده است");
      return () => controller.abort();
    }

    void getProduct(id, controller.signal)
      .then((product) => {
        if (!controller.signal.aborted) {
          setName(product.name);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setName("نام محصول در دسترس نیست");
        }
      });

    return () => controller.abort();
  }, [id]);

  return <span className="font-semibold text-ink">{name}</span>;
}
type BlogImageSelection = Selection & {
  onUploadStateChange?: (uploading: boolean) => void;
};

export function BlogImagePicker({
  value,
  disabled,
  onChange,
  onUploadStateChange,
}: BlogImageSelection) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const mounted = useRef(true);
  const uploadLock = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  async function uploadSelected(selected: File) {
    if (disabled || uploadLock.current) return;

    uploadLock.current = true;

    setBusy(true);
    setError("");

    onUploadStateChange?.(true);

    try {
      const mediaId = await uploadGenerationCover(selected);

      if (!mounted.current) return;

      if (!mediaId) {
        throw new Error("Media ID missing from upload response");
      }

      // The existing article metadata callback marks
      // the article dirty. It does not save the article.
      onChange(mediaId);

      // The uploaded media ID replaces the temporary preview.
      setFile(null);
    } catch (cause) {
      if (!mounted.current) return;

      setError(explainGenerationCoverUploadError(cause, "آپلود تصویر مقاله انجام نشد. "));
    } finally {
      uploadLock.current = false;

      if (mounted.current) {
        setBusy(false);
        onUploadStateChange?.(false);
      }
    }
  }

  function selectFile(selected: File) {
    if (disabled || uploadLock.current) return;

    setFile(selected);
    setError("");

    // Upload the media immediately.
    // Article saving remains manual.
    void uploadSelected(selected);
  }

  function removeImage() {
    if (disabled || uploadLock.current) return;

    setFile(null);
    setError("");

    if (value) {
      onChange("");
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 overflow-hidden rounded-2xl border border-border p-3 sm:p-4 [&_img]:max-w-full [&_img]:object-contain [&_label]:max-w-full [overflow-wrap:anywhere]">
      <GenerationCoverPicker
        imageLabel="تصویر مقاله"
        helpText="تصویر پس از انتخاب آپلود می‌شود. ثبت آن در مقاله با دکمه ذخیره اطلاعات انجام می‌شود."
        file={file}
        mediaId={value}
        disabled={Boolean(disabled || busy)}
        onSelect={selectFile}
        onRemove={removeImage}
      />

      {busy && (
        <p
          role="status"
          className="rounded-xl border border-brand/30 bg-canvas p-3 text-sm font-medium text-brand"
        >
          در حال آپلود تصویر مقاله...
        </p>
      )}

      {!busy && file && error && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => void uploadSelected(file)}
          className="rounded-xl border border-brand px-4 py-2 text-sm font-semibold text-brand disabled:opacity-50"
        >
          تلاش مجدد برای آپلود
        </button>
      )}

      {!busy && !file && value && (
        <p role="status" className="text-sm text-green-700">
          تصویر آپلود شده است؛ برای ثبت آن در مقاله، ذخیره اطلاعات را بزنید.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
