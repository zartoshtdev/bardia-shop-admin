"use client";

import { useEffect, useState } from "react";
import interactions from "./blog-interactions.module.css";

import { useEditorialList } from "../hooks/use-editorial-list";

import type { EditorialKind, EditorialRecord } from "../schemas/editorial";

import { ui } from "../shared/ui-copy";

import { EditorialCard } from "./editorial-card";

import { EditorialControls } from "./editorial-controls";

import { EditorialForm } from "./editorial-form";
import { fetchEditorial } from "../api/editorial-api";
import { clearEditorialDraft, readEditorialView, writeEditorialView } from "./editorial-workspace";

export function EditorialManager({ kind }: { kind: EditorialKind }) {
  const { filters, update, reload, data, loadState, error } = useEditorialList(kind);

  const [editing, setEditing] = useState<EditorialRecord | "new" | null>(null);

  const [saved, setSaved] = useState(false);
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    let live = true;

    const view = readEditorialView(kind);

    if (!view) {
      setRestoring(false);

      return () => {
        live = false;
      };
    }

    if (view.mode === "new") {
      setEditing("new");
      setRestoring(false);

      return () => {
        live = false;
      };
    }

    const controller = new AbortController();

    // Retrieve a fresh record from the existing API.
    void (async () => {
      try {
        for (let page = 1; page <= 25; page++) {
          const response = await fetchEditorial(
            kind,
            {
              page,
              limit: 100,
              sort: "newest",
            },
            controller.signal,
          );

          if (!live) {
            return;
          }

          const found = response.items.find((item) => item.id === view.id);

          if (found) {
            setEditing(found);
            return;
          }

          if (page >= response.pages || response.items.length === 0) {
            writeEditorialView(kind, null);
            return;
          }
        }
      } catch {
        // Keep list accessible during outages.
      } finally {
        if (live) {
          setRestoring(false);
        }
      }
    })();

    return () => {
      live = false;
      controller.abort();
    };
  }, [kind]);

  const isAuthor = kind === "authors";
  const totalPages = Math.max(1, data?.pages ?? 0);

  function savedSuccessfully() {
    writeEditorialView(kind, null);
    setEditing(null);
    setSaved(true);
    update({ page: 1 });
    reload();
  }

  if (restoring) {
    return (
      <p role="status" className="p-6 text-muted">
        در حال بازیابی صفحه...
      </p>
    );
  }

  if (editing !== null) {
    return (
      <div dir="rtl" className={interactions.scope}>
        <EditorialForm
          key={editing === "new" ? `new-${kind}` : `${editing.id}:${editing.version}`}
          kind={kind}
          record={editing === "new" ? null : editing}
          onClose={async () => {
            // Cancel explicitly discards an unsaved
            // creation draft, including the author image.
            // Editing existing records never clears
            // the independent creation draft.
            if (editing === "new") {
              await clearEditorialDraft(kind);
            }

            writeEditorialView(kind, null);
            setEditing(null);
          }}
          onSaved={savedSuccessfully}
        />
      </div>
    );
  }

  return (
    <div dir="rtl" className={`space-y-5 ${interactions.scope}`}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">
            {isAuthor ? ui.authors : ui.categories}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            writeEditorialView(kind, { mode: "new" });
            setEditing("new");
            setSaved(false);
          }}
          className="min-h-11 rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-brand"
        >
          {ui.add} {isAuthor ? ui.author : ui.category}
        </button>
      </header>

      {saved && (
        <p
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {ui.saved}
        </p>
      )}

      <EditorialControls
        kind={kind}
        query={filters.q}
        status={filters.status}
        sort={filters.sort}
        limit={filters.limit}
        onQuery={(q) => update({ q, page: 1 })}
        onStatus={(status) => update({ status, page: 1 })}
        onSort={(sort) => update({ sort, page: 1 })}
        onLimit={(limit) => update({ limit, page: 1 })}
      />

      {loadState === "loading" && (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface p-8 text-center text-muted"
        >
          {ui.loading}
        </p>
      )}

      {loadState === "error" && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}{" "}
          <button type="button" className="underline" onClick={reload}>
            {ui.retry}
          </button>
        </div>
      )}

      {loadState === "ready" && data?.items.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted">
          {ui.empty}
        </p>
      )}

      {loadState === "ready" && data && data.items.length > 0 && (
        <section aria-label={ui.list} className="grid gap-3 lg:grid-cols-2">
          {data.items.map((record) => (
            <EditorialCard
              key={record.id}
              record={record}
              onEdit={(item) => {
                writeEditorialView(kind, { mode: "edit", id: item.id });
                setEditing(item);
                setSaved(false);
              }}
            />
          ))}
        </section>
      )}

      {loadState === "ready" && data && (
        <nav
          aria-label={ui.pagination}
          className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted"
        >
          <span>
            {data.total.toLocaleString("fa-IR")} {ui.results}
            {" / "}
            {ui.page} {filters.page.toLocaleString("fa-IR")} {ui.from}{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              className="min-h-11 rounded-xl border border-border px-4 disabled:opacity-40"
              disabled={filters.page <= 1}
              onClick={() =>
                update({
                  page: Math.max(1, filters.page - 1),
                })
              }
            >
              {ui.previous}
            </button>

            <button
              type="button"
              className="min-h-11 rounded-xl border border-border px-4 disabled:opacity-40"
              disabled={filters.page >= totalPages}
              onClick={() =>
                update({
                  page: filters.page + 1,
                })
              }
            >
              {ui.next}
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
