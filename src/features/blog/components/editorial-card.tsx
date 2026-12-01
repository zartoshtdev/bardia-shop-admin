import type { EditorialRecord } from "../schemas/editorial";

import { ui } from "../shared/ui-copy";

type Props = {
  record: EditorialRecord;
  onEdit(record: EditorialRecord): void;
};

export function EditorialCard({ record, onEdit }: Props) {
  const isCategory = "name" in record;

  const title = isCategory ? record.name : record.display_name;

  const secondary = isCategory ? record.slug : record.bio;

  const time = new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
  }).format(new Date(record.updated_at));

  return (
    <article className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-brand/40">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words font-semibold text-ink">{title}</h3>

            <span
              className={
                record.active
                  ? "rounded-full bg-green-100 px-3 py-1 text-xs text-green-800"
                  : "rounded-full bg-canvas px-3 py-1 text-xs text-muted"
              }
            >
              {record.active ? ui.active : ui.inactive}
            </span>
          </div>

          <p className="line-clamp-2 break-words text-sm leading-6 text-muted">
            {secondary || ui.noDescription}
          </p>

          <p className="text-xs text-muted">
            {ui.revision} {record.version}
            {" / "}
            {ui.updated} {time}
            {isCategory ? ` / ${ui.position} ${record.position}` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onEdit(record)}
          aria-label={`${ui.edit} ${title}`}
          className="min-h-11 rounded-xl border border-border px-4 py-2 text-sm text-ink hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
        >
          {ui.edit}
        </button>
      </div>
    </article>
  );
}
