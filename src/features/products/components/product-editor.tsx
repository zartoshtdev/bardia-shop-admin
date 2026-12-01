"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import { z } from "zod";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import type {
  ProductDetail,
} from "../schemas/product-schema";

import {
  getProduct,
} from "../api/products-api";

import {
  ProductForm,
} from "./product-form";

type Props = {
  productId: string;
};

export function ProductEditor({
  productId,
}: Props) {
  const [product, setProduct] =
    useState<ProductDetail | null>(
      null,
    );

  const [error, setError] =
    useState<string | null>(
      null,
    );

  const [loading, setLoading] =
    useState(true);

  const [revision, setRevision] =
    useState(0);

  useEffect(() => {
    let active = true;

    const controller =
      new AbortController();

    setLoading(true);
    setError(null);
    setProduct(null);

    if (
      !z.uuid().safeParse(
        productId,
      ).success
    ) {
      setError(
        "شناسه محصول معتبر نیست.",
      );

      setLoading(false);

      return () => {
        active = false;
      };
    }

    void getProduct(
      productId,
      controller.signal,
    ).then(
      (detail) => {
        if (!active) {
          return;
        }

        setProduct(detail);
        setLoading(false);
      },

      (cause: unknown) => {
        if (
          !active ||
          controller.signal.aborted
        ) {
          return;
        }

        if (
          cause instanceof ApiError &&
          cause.status === 401
        ) {
          window.location.replace(
            "/login",
          );

          return;
        }

        setError(
          cause instanceof ApiError &&
            cause.status === 404
            ? "این محصول پیدا نشد؛ ممکن است حذف شده باشد."
            : "دریافت جزئیات محصول ناموفق بود.",
        );

        setLoading(false);
      },
    );

    return () => {
      active = false;

      controller.abort();
    };
  }, [
    productId,
    revision,
  ]);

  if (loading) {
    return (
      <p
        role="status"
        className="rounded-2xl border border-border bg-surface p-8 text-center text-muted"
      >
        در حال دریافت جزئیات محصول...
      </p>
    );
  }

  if (error || !product) {
    return (
      <section
        role="alert"
        className="space-y-4 rounded-2xl border border-border bg-surface p-6"
      >
        <p className="text-sm text-red-700">
          {error ??
            "محصولی برای ویرایش وجود ندارد."}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              setRevision(
                (value) => value + 1,
              )
            }
            className="min-h-11 rounded-xl border border-border px-4"
          >
            تلاش مجدد
          </button>

          <Link
            href="/products"
            className="inline-flex min-h-11 items-center rounded-xl border border-border px-4"
          >
            بازگشت به محصولات
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link
          href={`/products/${product.id}`}
          className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold text-ink hover:bg-canvas"
        >
          جزئیات، موجودی و تاریخچه محصول
        </Link>
      </div> 

      <ProductForm
        key={product.id}
        initialProduct={product}
      />
    </div>
  );
}