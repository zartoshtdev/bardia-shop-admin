import { Suspense } from "react";

import type { Metadata } from "next";

import {
  ProductsManager,
} from "@/features/products/components/products-manager";

export const metadata: Metadata = {
  title: "مدیریت محصولات | پنل مدیریت",
  description:
    "نمایش و مدیریت فهرست محصولات فروشگاه",
};

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted"
        >
          در حال آماده‌سازی صفحه محصولات...
        </div>
      }
    >
      <ProductsManager />
    </Suspense>
  );
}