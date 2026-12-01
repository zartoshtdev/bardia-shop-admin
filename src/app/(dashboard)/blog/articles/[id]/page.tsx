import type { Metadata } from "next";
import { ArticleForm } from "@/features/blog/articles/article-form";
import { t } from "@/features/blog/articles/copy";
export const metadata: Metadata = { title: t.editArticle };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ArticleForm id={id} />;
}
