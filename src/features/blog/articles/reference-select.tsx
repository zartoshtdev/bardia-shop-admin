"use client";

import { isBrowserOffline } from "../operations/generation-connectivity";

import { useEffect, useId, useRef, useState } from "react";
import { browserApi } from "@/shared/lib/api/browser-client";
import type { EditorialPage } from "../schemas/editorial";
import { t } from "./copy";

type Kind = "authors" | "categories";
type Option = { id: string; name: string };

export type ReferenceLookup = {
  query: string;
  phase: "idle" | "loading" | "ready" | "selected" | "offline" | "error";
  matches: Option[];
};

type Props = {
  singleInput?: boolean;
  searchScope?: "generation" | "articles-filter" | "articles-edit";
  kind: Kind;
  label: string;
  value: string;
  disabled?: boolean;
  onChange(id: string): void;
  onLookup?: (lookup: ReferenceLookup) => void;
};

const controlClass =
  "mt-1 block min-h-11 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand";

function ClassicReferenceSelect({ kind, label, value, disabled = false, onChange }: Props) {
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<Option[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (disabled || isBrowserOffline()) {
      setState("ready");
      return;
    }
    const controller = new AbortController();
    setState("loading");

    const timer = window.setTimeout(
      () => {
        const params = new URLSearchParams({
          page: "1",
          limit: "100",
          sort: "newest",
          active: "true",
        });
        if (search.trim()) params.set("q", search.trim());

        if (isBrowserOffline()) {
          setState("error");
          return;
        }
        void browserApi<EditorialPage>(`/api/admin/article-${kind}?${params.toString()}`, {
          signal: controller.signal,
        })
          .then((data) => {
            if (controller.signal.aborted) return;
            setOptions(
              data.items.map((item) => ({
                id: item.id,
                name: "display_name" in item ? item.display_name : item.name,
              })),
            );
            setState("ready");
          })
          .catch(() => {
            if (controller.signal.aborted) return;
            setState("error");
          });
      },
      search.trim() ? 250 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [kind, search, disabled]);

  const selectedIsVisible = options.some((item) => item.id === value);

  return (
    <fieldset className="space-y-1">
      <legend className="text-sm font-medium text-ink">{label}</legend>
      <input
        type="search"
        maxLength={200}
        value={search}
        disabled={disabled}
        aria-label={`${t.search} ${label}`}
        placeholder={t.findReference}
        className={controlClass}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select
        value={value}
        disabled={disabled}
        aria-label={label}
        className={controlClass}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{t.anyReference}</option>
        {value && !selectedIsVisible && (
          <option value={value}>
            {t.savedReference}: {value}
          </option>
        )}
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      {state === "loading" && (
        <p role="status" className="text-xs text-muted">
          {t.loadingReferences}
        </p>
      )}
      {state === "error" && (
        <p role="alert" className="text-xs text-red-700">
          {t.referenceError}
        </p>
      )}
      {state === "ready" && options.length >= 100 && (
        <p className="text-xs text-muted">{t.narrowReference}</p>
      )}
    </fieldset>
  );
}

// The AI generation form uses one search box.
// Other admin pages retain the classic selector.

const queryKey = (kind: Kind) => `bardia:blog:generation:reference-query:v1:${kind}`;

const labelKey = (kind: Kind, id: string) =>
  `bardia:blog:generation:reference-label:v1:${kind}:${id}`;

function storageGet(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function storageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage may be blocked by browser settings.
  }
}

function SearchReference({
  kind,
  label,
  value,
  disabled = false,
  onChange,
  searchScope = "generation",
  onLookup,
}: Props) {
  const listId = useId();
  const typing = useRef(false);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [active, setActive] = useState(0);
  const [networkTick, setNetworkTick] = useState(0);
  const [pendingEdit, setPendingEdit] = useState(false);

  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "offline" | "error">("idle");

  const generation = searchScope === "generation";
  const editing = searchScope === "articles-edit";

  const fieldName = kind === "authors" ? "نویسنده" : "دسته‌بندی";

  function nameKey(id: string): string {
    return generation
      ? labelKey(kind, id)
      : `bardia:blog:articles:reference-label:v1:${kind}:${id}`;
  }

  function saveSelected(item: Option): void {
    storageSet(nameKey(item.id), item.name);

    if (generation) {
      storageSet(queryKey(kind), item.name);
    }
  }

  // Generation keeps its original storage keys.
  // Listing/editing do not overwrite the AI draft search.
  useEffect(() => {
    if (typing.current) return;

    const cached = value ? storageGet(nameKey(value)) : "";

    if (cached) {
      setQuery(cached);
    } else if (generation) {
      setQuery(storageGet(queryKey(kind)));
    } else if (!value) {
      setQuery("");
    }
  }, [kind, value, searchScope]);

  // Resolve saved author/category IDs, including inactive ones.
  useEffect(() => {
    if (!value || storageGet(nameKey(value)) || disabled || isBrowserOffline()) {
      return;
    }

    const controller = new AbortController();

    void (async () => {
      try {
        for (let pageNumber = 1; pageNumber <= 10; pageNumber++) {
          if (controller.signal.aborted || isBrowserOffline()) {
            return;
          }

          const params = new URLSearchParams({
            page: String(pageNumber),
            limit: "100",
            sort: "newest",
          });

          const result = await browserApi<EditorialPage>(
            `/api/admin/article-${kind}?${params.toString()}`,
            {
              signal: controller.signal,
            },
          );

          if (controller.signal.aborted) {
            return;
          }

          const item = result.items
            .map((entry) => ({
              id: entry.id,
              name: "display_name" in entry ? entry.display_name : entry.name,
            }))
            .find((entry) => entry.id === value);

          if (item) {
            storageSet(nameKey(item.id), item.name);

            if (!typing.current) {
              setQuery(item.name);
            }

            return;
          }

          if (pageNumber >= result.pages) {
            return;
          }
        }
      } catch {
        // Do not clear an existing selection
        // when its display name cannot be loaded.
      }
    })();

    return () => {
      controller.abort();
    };
  }, [kind, value, searchScope, disabled]);

  useEffect(() => {
    const reconnect = () => {
      setNetworkTick((count) => count + 1);
    };

    window.addEventListener("online", reconnect);

    window.addEventListener("offline", reconnect);

    if (generation) {
      const clear = () => {
        typing.current = false;

        setQuery("");
        setOptions([]);
        setOpen(false);
        setPendingEdit(false);
      };

      window.addEventListener("bardia-generation-clear-form", clear);

      return () => {
        window.removeEventListener("online", reconnect);

        window.removeEventListener("offline", reconnect);

        window.removeEventListener("bardia-generation-clear-form", clear);
      };
    }

    return () => {
      window.removeEventListener("online", reconnect);

      window.removeEventListener("offline", reconnect);
    };
  }, [generation]);

  // Debounced server search.
  useEffect(() => {
    if (
      (!open && !(searchScope === "articles-filter" && typing.current && query.trim())) ||
      disabled
    ) {
      return;
    }

    if (isBrowserOffline()) {
      setStatus("offline");
      setOptions([]);

      if (searchScope === "articles-filter" && query.trim()) {
        onLookup?.({
          query,
          phase: "offline",
          matches: [],
        });
      }

      return;
    }

    const controller = new AbortController();

    setStatus("loading");

    const timer = window.setTimeout(
      () => {
        if (isBrowserOffline()) {
          setOptions([]);
          setStatus("offline");

          if (searchScope === "articles-filter" && query.trim()) {
            onLookup?.({
              query,
              phase: "offline",
              matches: [],
            });
          }

          return;
        }

        const params = new URLSearchParams({
          page: "1",
          limit: "100",
          sort: "newest",
        });

        if (searchScope !== "articles-filter") {
          params.set("active", "true");
        }

        const lookupText =
          searchScope === "articles-filter"
            ? query.trim().replace(/ي/g, "ی").replace(/ك/g, "ک")
            : query.trim();

        if (lookupText) {
          params.set("q", lookupText);
        }

        void browserApi<EditorialPage>(`/api/admin/article-${kind}?${params.toString()}`, {
          signal: controller.signal,
        })
          .then((result) => {
            if (controller.signal.aborted) {
              return;
            }

            setOptions(
              result.items.map((entry) => ({
                id: entry.id,
                name: "display_name" in entry ? entry.display_name : entry.name,
              })),
            );

            setActive(0);
            setStatus("ready");

            if (searchScope === "articles-filter" && query.trim()) {
              onLookup?.({
                query,
                phase: "ready",
                matches: result.items.map((entry) => ({
                  id: entry.id,
                  name: "display_name" in entry ? entry.display_name : entry.name,
                })),
              });
            }
          })
          .catch(() => {
            if (controller.signal.aborted) {
              return;
            }

            setOptions([]);

            setStatus(isBrowserOffline() ? "offline" : "error");

            if (searchScope === "articles-filter" && query.trim()) {
              onLookup?.({
                query,
                phase: isBrowserOffline() ? "offline" : "error",
                matches: [],
              });
            }
          });
      },
      query.trim() ? 250 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [kind, query, open, disabled, networkTick]);

  function choose(item: Option): void {
    typing.current = false;

    saveSelected(item);

    setQuery(item.name);
    setPendingEdit(false);
    setOpen(false);

    onChange(item.id);

    if (searchScope === "articles-filter") {
      onLookup?.({
        query: item.name,
        phase: "selected",
        matches: [item],
      });
    }
  }

  function clear(): void {
    typing.current = false;

    if (generation) {
      storageSet(queryKey(kind), "");
    }

    setQuery("");
    setOptions([]);
    setPendingEdit(false);
    setOpen(false);

    onChange("");

    if (searchScope === "articles-filter") {
      onLookup?.({
        query: "",
        phase: "idle",
        matches: [],
      });
    }
  }

  return (
    <fieldset
      className="relative min-w-0 space-y-1"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <legend className="text-sm font-medium text-ink">{label}</legend>

      <div className="relative">
        <input
          type={editing ? "text" : "search"}
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && status === "ready" && options[active] ? `${listId}-option-${active}` : undefined
          }
          placeholder={`جست‌وجوی ${fieldName}...`}
          autoComplete="off"
          maxLength={200}
          disabled={disabled}
          value={query}
          className={`${controlClass} ${query ? "pl-12" : ""}`}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            const next = event.target.value;

            typing.current = true;

            setQuery(next);
            setOpen(true);
            setActive(0);

            if (generation) {
              storageSet(queryKey(kind), next);
            }

            setPendingEdit(editing && Boolean(value));

            // Editing: keep the original ID until
            // a replacement is actually selected.
            if (value && !editing) {
              onChange("");
            }

            if (searchScope === "articles-filter") {
              onLookup?.({
                query: next,
                phase: next.trim() ? "loading" : "idle",
                matches: [],
              });
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);

              setActive((current) =>
                options.length
                  ? (current + (event.key === "ArrowDown" ? 1 : -1) + options.length) %
                    options.length
                  : 0,
              );
            } else if (event.key === "Enter") {
              event.preventDefault();

              if (open && status === "ready" && options[active]) {
                choose(options[active]);
              }
            }
          }}
        />

        {(query || value) && !disabled && (
          <button
            type="button"
            aria-label={`پاک‌کردن ${fieldName}`}
            className={`absolute left-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-muted hover:text-ink ${editing ? "text-2xl leading-none" : ""}`}
            onClick={clear}
          >
            ×
          </button>
        )}
      </div>

      {pendingEdit && (
        <p className="text-xs text-muted">
          برای تغییر {fieldName}، یکی از نتایج را انتخاب کنید؛ انتخاب قبلی حفظ می‌شود.
        </p>
      )}

      {value && !query && (
        <p className="text-xs text-muted">انتخاب قبلی حفظ شده است؛ برای تغییر جست‌وجو کنید.</p>
      )}

      {open && !disabled && (
        <div className="absolute inset-x-0 z-40 mt-1 max-h-64 overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-xl">
          {status === "loading" && (
            <p role="status" className="p-3 text-sm text-muted">
              در حال جست‌وجو...
            </p>
          )}

          {status === "offline" && (
            <p role="alert" className="p-3 text-sm text-red-700">
              اینترنت قطع است؛ جست‌وجو امکان‌پذیر نیست.
            </p>
          )}

          {status === "error" && (
            <div role="status" className="p-3 text-sm text-red-700">
              دریافت {fieldName} ناموفق بود.
              <button
                type="button"
                className="mr-2 underline"
                onClick={() => setNetworkTick((count) => count + 1)}
              >
                تلاش دوباره
              </button>
            </div>
          )}

          {status === "ready" && options.length === 0 && (
            <p role="status" className="p-3 text-sm text-muted">
              نتیجه‌ای یافت نشد.
            </p>
          )}

          <ul id={listId} role="listbox" aria-label={`نتایج ${fieldName}`}>
            {status === "ready" &&
              options.map((item, index) => (
                <li key={item.id} role="presentation">
                  <button
                    id={`${listId}-option-${index}`}
                    role="option"
                    aria-selected={item.id === value}
                    type="button"
                    className={`w-full rounded-lg px-3 py-2 text-right text-sm hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand ${index === active ? "bg-canvas" : ""}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => choose(item)}
                  >
                    {item.name}
                  </button>
                </li>
              ))}
          </ul>

          {status === "ready" && options.length >= 100 && (
            <p className="p-2 text-xs text-muted">برای نتایج بیشتر، نام دقیق‌تری تایپ کنید.</p>
          )}
        </div>
      )}
    </fieldset>
  );
}

// Public API remains compatible with existing admin pages.
export function ReferenceSelect(props: Props) {
  return props.singleInput ? <SearchReference {...props} /> : <ClassicReferenceSelect {...props} />;
}
