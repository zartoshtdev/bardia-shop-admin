import type { Metadata } from "next";
import { EditorialManager } from "@/features/blog/components/editorial-manager";
import { ui } from "@/features/blog/shared/ui-copy";

export const metadata: Metadata = { title: ui.categories };

export default function BlogCategoriesPage() {
  return <EditorialManager kind="categories" />;
}
