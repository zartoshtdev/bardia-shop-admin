import type { PublicationPreview } from "./publication-schema";

type Props = {
  context: PublicationPreview["context"];
};

export function PublicationReferences({ context }: Props) {
  return (
    <section className="space-y-3 rounded-xl border border-border p-4 text-sm">
      <h2 className="font-semibold">ارجاعات بررسی‌شده توسط سرور</h2>

      <p>نویسنده: {context.author?.display_name ?? "انتخاب نشده"}</p>

      <p>دسته‌بندی: {context.category?.name ?? "انتخاب نشده"}</p>

      <p>تعداد محصولات مرتبط: {context.products.length}</p>

      <ul className="list-inside list-disc space-y-1">
        {context.products.map((product) => (
          <li key={product.id}>{product.name}</li>
        ))}
      </ul>

      <p>تعداد رسانه‌های مرتبط: {context.media.length}</p>
    </section>
  );
}
