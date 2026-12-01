import type { ArticleDetail } from "./schema";
import type { PublicationPreview } from "./publication-schema";

type Props = {
  detail: ArticleDetail;
  preview: PublicationPreview;
};

export function PublicationSnapshot({ detail, preview }: Props) {
  return (
    <section className="space-y-2 rounded-xl border border-border bg-surface p-4 text-sm">
      <h2 className="font-semibold">مشخصات نسخه ذخیره‌شده</h2>

      <p>عنوان: {preview.article.draft.title}</p>

      <p dir="ltr" className="break-all text-left">
        {preview.article.draft.slug}
      </p>

      <p>شماره نسخه مقاله: {detail.version}</p>

      <p className="break-all">شناسه نسخه کاری: {detail.working_revision_id}</p>

      {detail.scheduled_revision_id && (
        <p className="break-all text-amber-800">
          نسخه زمان‌بندی‌شده: {detail.scheduled_revision_id}
        </p>
      )}

      {detail.published_revision_id && (
        <p className="break-all text-green-700">نسخه منتشرشده: {detail.published_revision_id}</p>
      )}
    </section>
  );
}
