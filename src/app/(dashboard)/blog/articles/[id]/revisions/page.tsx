import type { Metadata } from "next";

import { RevisionPanel } from "@/features/blog/articles/revision-panel";

export const metadata: Metadata = {
  title: "تاریخچه نسخه‌های مقاله",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <RevisionPanel id={id} />;
}
