import type { ArticleDetail } from "./schema";

export function PublicationStatus({ article }: { article: ArticleDetail | null }) {
  if (!article) return null;

  const scheduleError = article.schedule_error;

  return (
    <section className="space-y-2 text-sm">
      <p>
        وضعیت: {article.status}
        {" | "}
        شماره نسخه: {article.version}
      </p>

      <p className="break-all">نسخه کاری: {article.working_revision_id}</p>

      {article.published_revision_id && (
        <p className="break-all text-green-700">نسخه منتشرشده: {article.published_revision_id}</p>
      )}

      {article.scheduled_revision_id && (
        <p className="break-all text-amber-800">
          نسخه زمان‌بندی‌شده: {article.scheduled_revision_id}
        </p>
      )}

      {article.scheduled_at && (
        <p>زمان انتشار: {new Date(article.scheduled_at).toLocaleString("fa-IR")}</p>
      )}

      {scheduleError && (
        <p role="alert" className="rounded-xl border border-red-400 p-3 text-red-700">
          خطای زمان‌بندی: {scheduleError.message} ({scheduleError.code})
          <br />
          {new Date(scheduleError.at).toLocaleString("fa-IR")}
        </p>
      )}
    </section>
  );
}
