import Link from "next/link";

/**
 * Independent article stage.
 * Its final design can be implemented later.
 */
export function GeneratedDraftStage({ articleId }: { articleId: string }) {
  return (
    <section
      aria-label="مقاله تولیدشده"
      className="
        rounded-2xl border border-border
        bg-surface p-5
      "
    >
      <h2 className="font-semibold">پیش‌نویس مقاله آماده است.</h2>

      <Link
        className="
          mt-3 inline-flex rounded-xl
          border border-border px-4 py-2 text-brand
        "
        href={`/blog/articles/${encodeURIComponent(articleId)}`}
      >
        مشاهده پیش‌نویس
      </Link>
    </section>
  );
}
