import type { Metadata } from "next";

import { OrderDetails } from "@/features/orders/components/order-details";

export const metadata: Metadata = {
  title: "جزئیات سفارش | پنل مدیریت",
};

export const dynamic = "force-dynamic";

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <OrderDetails id={id} />;
}