"use client";

import { isBrowserOffline } from "./generation-connectivity";

import { useEffect, useRef, useState } from "react";

import { getProduct, getProducts } from "@/features/products/api/products-api";

import { readProductListFilters } from "@/features/products/shared/lib/product-query";

const control = "mt-1 min-h-10 w-full rounded-xl border border-border bg-canvas p-2 text-sm";

export function GenerationProductPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  const [term, setTerm] = useState("");
  const [items, setItems] = useState<
    Array<{
      id: string;
      name: string;
    }>
  >([]);

  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function search(nextPage: number) {
    if (isBrowserOffline()) {
      setError("اینترنت قطع است. جست‌وجو و بررسی محصول " + "پس از اتصال مجدد امکان‌پذیر است.");
      return;
    }

    controller.current?.abort();

    const ctrl = new AbortController();
    controller.current = ctrl;

    setBusy(true);
    setError("");

    try {
      const defaults = readProductListFilters(new URLSearchParams());

      const result = await getProducts(
        {
          ...defaults,
          q: term.trim(),
          status: "published",
          page: nextPage,
          limit: 20,
          sort: "newest",
        },
        ctrl.signal,
      );

      if (ctrl.signal.aborted) {
        return;
      }

      setItems(
        result.items
          .filter((item) => (item as { status?: string }).status === "published")
          .map((item) => ({
            id: item.id,
            name: item.name,
          })),
      );

      setPage(nextPage);
      setPages(result.pages);
    } catch {
      if (!ctrl.signal.aborted) {
        setError("جست‌وجوی محصول ناموفق بود.");
      }
    } finally {
      if (!ctrl.signal.aborted) {
        setBusy(false);
      }
    }
  }

  async function choose(id: string) {
    if (isBrowserOffline()) {
      setError("اینترنت قطع است. جست‌وجو و بررسی محصول " + "پس از اتصال مجدد امکان‌پذیر است.");
      return;
    }

    controller.current?.abort();

    const ctrl = new AbortController();
    controller.current = ctrl;

    setBusy(true);
    setError("");

    try {
      const detail = await getProduct(id, ctrl.signal);

      if (ctrl.signal.aborted) {
        return;
      }

      if ((detail as { status?: string }).status !== "published") {
        setError("فقط محصول منتشرشده قابل انتخاب است.");
        return;
      }

      onChange(id);
    } catch {
      if (!ctrl.signal.aborted) {
        setError("بررسی محصول ناموفق بود.");
      }
    } finally {
      if (!ctrl.signal.aborted) {
        setBusy(false);
      }
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          className={control}
          aria-label="جست‌وجوی محصول"
          value={term}
          maxLength={200}
          disabled={disabled || busy}
          onChange={(e) => setTerm(e.target.value)}
        />

        <button
          type="button"
          className="rounded-xl border px-4"
          disabled={disabled || busy}
          onClick={() => void search(1)}
        >
          جست‌وجو
        </button>
      </div>

      <p className="text-xs text-muted">محصول منتشرشده حتی با موجودی صفر قابل استفاده است.</p>

      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}

      {items.map((item) => (
        <button
          className="block w-full rounded-lg border border-border p-2 text-right text-xs"
          key={item.id}
          type="button"
          disabled={disabled || busy}
          onClick={() => void choose(item.id)}
        >
          {item.name}
          {value === item.id ? " ✓" : ""}
        </button>
      ))}

      {pages > 1 && (
        <div className="flex gap-3 text-xs">
          <button
            type="button"
            disabled={disabled || busy || page <= 1}
            onClick={() => void search(page - 1)}
          >
            قبلی
          </button>

          <span>
            {page}/{pages}
          </span>

          <button
            type="button"
            disabled={disabled || busy || page >= pages}
            onClick={() => void search(page + 1)}
          >
            بعدی
          </button>
        </div>
      )}

      {value && (
        <p className="break-all text-xs" dir="ltr">
          {value}
        </p>
      )}
    </div>
  );
}
