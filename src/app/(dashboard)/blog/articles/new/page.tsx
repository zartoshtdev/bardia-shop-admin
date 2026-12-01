import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { t } from "@/features/blog/articles/copy";

export const metadata: Metadata = {
  title: t.newArticle,
};

export default function Page() {
  redirect("/blog/generation");
}
