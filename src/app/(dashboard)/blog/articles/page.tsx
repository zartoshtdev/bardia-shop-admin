import type { Metadata } from "next";
import { ArticleList } from "@/features/blog/articles/article-list";
import { t } from "@/features/blog/articles/copy";

export const metadata: Metadata = { title: t.articles };

export default function ArticlesPage() {
  return <ArticleList />;
}
