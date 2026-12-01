import type {
  Metadata,
} from "next";

import {
  ProductEditor,
} from "@/features/products/components/product-editor";

export const metadata: Metadata = {
  title: "ویرایش محصول | پنل مدیریت",
};

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditProductPage({
  params,
}: Props) {
  const { id } = await params;

  return (
    <ProductEditor
      productId={id}
    />
  );
}