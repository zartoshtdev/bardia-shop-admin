import type {
  Metadata,
} from "next";

import {
  ProductDetails,
} from "@/features/products/components/product-details";

export const metadata: Metadata = {
  title: "جزئیات محصول | پنل مدیریت",
};

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ProductDetailsPage({
  params,
}: Props) {
  const { id } = await params;

  return (
    <ProductDetails
      productId={id}
    />
  );
}