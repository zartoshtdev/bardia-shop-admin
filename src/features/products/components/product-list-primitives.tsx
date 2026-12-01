"use client";

import {
  useEffect,
  useState,
} from "react";

import { Package } from "lucide-react";

import type {
  ProductListItem,
  MatchedVariant,
} from "../schemas/product-schema";

import type {
  NamedOption,
} from "../hooks/use-products-catalog";

const numberFormatter =
  new Intl.NumberFormat("fa-IR");

const dateFormatter =
  new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",

    year: "numeric",
    month: "short",
    day: "numeric",
  });

export function formatCount(
  value: number,
): string {
  return numberFormatter.format(value);
}

export function formatToman(
  value: string,
): string {
  return `${numberFormatter.format(
    BigInt(value),
  )} تومان`;
}

export function formatCreatedAt(
  value: string,
): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "نامشخص"
    : dateFormatter.format(date);
}

export function optionName(
  id: string | null,
  items: NamedOption[],
): string {
  if (id === null) {
    return "بدون برند";
  }

  return (
    items.find(
      (item) => item.id === id,
    )?.name ??
    `شناسه: ${id.slice(0, 8)}…`
  );
}

const STATUS: Record<
  ProductListItem["status"],
  string
> = {
  draft: "پیش‌نویس",

  published: "منتشرشده",

  archived: "آرشیوشده",
};

export function ProductStatusBadge({
  status,
}: {
  status: ProductListItem["status"];
}) {
  const color =
    status === "published"
      ? "border-green-200 bg-green-50 text-green-800"
      : status === "archived"
        ? "border-slate-200 bg-slate-100 text-slate-700"
        : "border-amber-200 bg-amber-50 text-amber-800";

  return (
    <span
      className={`inline-flex shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${color}`}
    >
      {STATUS[status]}
    </span>
  );
}

export function ProductThumbnail({
  product,
  large = false,
}: {
  product: ProductListItem;
  large?: boolean;
}) {
  const id = product.images[0];

  const [failed, setFailed] =
    useState(false);

  useEffect(() => {
    setFailed(false);
  }, [id]);

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-canvas text-muted ${
        large ? "size-20" : "size-12"
      }`}
    >
      {id && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/media/${encodeURIComponent(id)}`}
          alt={`تصویر ${product.name}`}
          loading="lazy"
          onError={() =>
            setFailed(true)
          }
          className="size-full object-contain"
        />
      ) : (
        <Package
          size={large ? 28 : 20}
          aria-label="بدون تصویر"
        />
      )}
    </span>
  );
}

export function MatchedVariantSummary({
  variants,
}: {
  variants: MatchedVariant[];
}) {
  const sample = variants[0];

  if (!sample) {
    return (
      <span className="text-xs text-muted">
        تنوع مطابقی وجود ندارد.
      </span>
    );
  }

  return (
    <div className="min-w-0 space-y-1">
      <p className="break-all text-sm font-medium text-ink">
        {sample.sku}
      </p>

      <p className="text-xs text-muted">
        {formatCount(
          variants.length,
        )}{" "}
        تنوع مطابق فیلتر
      </p>
    </div>
  );
}