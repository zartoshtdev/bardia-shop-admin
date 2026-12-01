import type { Metadata } from "next";

import { PublicationControls } from "@/features/blog/articles/publication-controls";

export const metadata: Metadata = {
  title: "کنترل انتشار مقاله",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <main className="mx-auto w-full max-w-6xl">
      <PublicationControls id={id} />
    </main>
  );
}
