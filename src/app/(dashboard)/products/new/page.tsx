import type {
  Metadata,
} from "next";

import {
  ProductForm,
} from "@/features/products/components/product-form";

export const metadata: Metadata = {
  title: "ایجاد محصول | پنل مدیریت",
  description:
    "ثبت محصول جدید در فروشگاه",
};

export default function NewProductPage() {
  return <ProductForm />;
}