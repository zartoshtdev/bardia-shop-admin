import type { Metadata } from "next";

import { BrandsManager } from "@/features/brands/components/brands-manager";

export const metadata: Metadata = {
  title: "برندها | پنل مدیریت",
};

export default function BrandsPage() {
  return <BrandsManager />;
}