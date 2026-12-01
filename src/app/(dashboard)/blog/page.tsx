import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, FolderTree, UsersRound, Sparkles } from "lucide-react";
import { ui } from "@/features/blog/shared/ui-copy";
import { t } from "@/features/blog/articles/copy";

export const metadata: Metadata = { title: ui.blogTitle };

const entries = [
  {
    href: "/blog/articles",
    title: t.articles,
    Icon: BookOpen,
  },
  {
    href: "/blog/authors",
    title: ui.authors,
    Icon: UsersRound,
  },
  {
    href: "/blog/categories",
    title: ui.categories,
    Icon: FolderTree,
  },
  {
    href: "/blog/generation",
    title: "تولید مقاله با هوش مصنوعی",
    Icon: Sparkles,
  },
] as const;

export default function BlogHomePage() {
  return (
    <div dir="rtl" className="space-y-6">
      <header className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-bold leading-9 text-ink sm:text-3xl">{ui.blogTitle}</h1>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {entries.map(({ href, title, Icon }) => (
          <Link
            key={href}
            href={href}
            className="rounded-2xl border border-border bg-surface p-6 transition hover:border-brand focus-visible:outline-2 focus-visible:outline-brand"
          >
            <Icon className="text-brand" size={26} aria-hidden="true" />

            <h2 className="mt-4 text-lg font-semibold text-ink">{title}</h2>

            <span className="mt-4 inline-block text-sm font-semibold text-brand">{ui.open}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
