import { Suspense } from "react";
import type { Metadata } from "next";

import { OrdersManager } from "@/features/orders/components/orders-manager";

export const metadata: Metadata = {
  title: "مدیریت سفارش‌ها | پنل مدیریت",
  description: "مشاهده و مدیریت سفارش‌های فروشگاه",
};

export const dynamic = "force-dynamic";

function OrdersFallback() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h1 className="text-xl font-bold text-ink">
        مدیریت سفارش‌ها
      </h1>

      <p role="status" className="mt-3 text-sm text-muted">
        در حال آماده‌سازی فهرست سفارش‌ها...
      </p>
    </section>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersFallback />}>
      <OrdersManager />
    </Suspense>
  );
}