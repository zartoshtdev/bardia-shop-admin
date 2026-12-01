"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import {
  Check,
  Search,
} from "lucide-react";

export type ProductSelectOption = {
  id: string;
  label: string;
};

type Props = {
  id: string;
  value: string;
  options: readonly ProductSelectOption[];
  onChange: (id: string) => void;
  emptyLabel: string;
  placeholder: string;
  disabled?: boolean;
};

const MAX_VISIBLE_OPTIONS = 50;

/*
 * ============================================================
 * 01. SEARCH NORMALIZATION
 * ============================================================
 *
 * Keep the original option labels for display.
 * Normalize only the text used for searching.
 *
 * No backend data is modified.
 */

function normalizeSearch(
  value: string,
): string {
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(
      /[\u064B-\u065F\u0670]/g,
      "",
    )
    .replace(
      /[\u200C\u200D/\\|←→]/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fa");
}

/*
 * ============================================================
 * 02. SEARCHABLE SELECT
 * ============================================================
 *
 * Shared by product category and product brand fields.
 *
 * Important:
 * - Typing does not update the product form.
 * - Only selecting an option commits an ID.
 * - Escape and Tab cancel the search.
 * - The current value is restored after closing.
 * - Enter must never submit the product form.
 * - Backend requests are NOT made by this component.
 */

export function ProductSearchableSelect({
  id,
  value,
  options,
  onChange,
  emptyLabel,
  placeholder,
  disabled = false,
}: Props) {
  const listId =
    `${useId()}-options`;

  const rootRef =
    useRef<HTMLDivElement>(null);

  const inputRef =
    useRef<HTMLInputElement>(null);

  const [open, setOpen] =
    useState(false);

  const [query, setQuery] =
    useState("");

  const [activeIndex, setActiveIndex] =
    useState(-1);

  /*
   * ============================================================
   * 03. CURRENT SELECTION
   * ============================================================
   *
   * An unknown selected ID is not silently cleared.
   */

  const selectedLabel = value
    ? options.find(
        (option) =>
          option.id === value,
      )?.label ??
      "گزینه انتخاب‌شده در فهرست فعلی موجود نیست"
    : emptyLabel;

  /*
   * ============================================================
   * 04. SEARCH INDEX
   * ============================================================
   *
   * Build normalized option labels only when the option list
   * changes, not on every typed character.
   */

  const indexedOptions = useMemo(
    () =>
      options.map((option) => {
        const text =
          normalizeSearch(
            option.label,
          );

        return {
          ...option,
          searchText: text,
          compactText:
            text.replace(/\s/g, ""),
        };
      }),
    [options],
  );

  const normalizedQuery =
    normalizeSearch(query);

  const compactQuery =
    normalizedQuery.replace(
      /\s/g,
      "",
    );

  /*
   * ============================================================
   * 05. FILTER RESULTS
   * ============================================================
   *
   * Search all loaded options.
   * Render only a limited number of results.
   */

  const matchingOptions = useMemo(() => {
    if (!normalizedQuery) {
      return indexedOptions;
    }

    return indexedOptions.filter(
      (option) =>
        option.searchText.includes(
          normalizedQuery,
        ) ||
        option.compactText.includes(
          compactQuery,
        ),
    );
  }, [
    indexedOptions,
    normalizedQuery,
    compactQuery,
  ]);

  const showEmptyOption =
    !normalizedQuery ||
    normalizeSearch(
      emptyLabel,
    ).includes(normalizedQuery);

  const visibleOptions:
    ProductSelectOption[] = [
    ...(showEmptyOption
      ? [
          {
            id: "",
            label: emptyLabel,
          },
        ]
      : []),

    ...matchingOptions.slice(
      0,
      MAX_VISIBLE_OPTIONS,
    ),
  ];

  /*
   * ============================================================
   * 06. OPEN / CLOSE / SELECT
   * ============================================================
   */

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
  }, []);

  function choose(
    nextId: string,
  ) {
    /*
     * Selecting the existing value must not trigger
     * the parent form's category-reset behavior.
     */

    if (nextId !== value) {
      onChange(nextId);
    }

    close();

    inputRef.current?.blur();
  }

  /*
   * ============================================================
   * 07. KEYBOARD SUPPORT
   * ============================================================
   *
   * Arrow keys: navigate
   * Enter: select highlighted option
   * Escape: cancel
   * Tab: leave field without changing selection
   */

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();

        close();

        inputRef.current?.blur();
      }

      return;
    }

    if (event.key === "Tab") {
      close();
      return;
    }

    if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp"
    ) {
      event.preventDefault();

      if (!open) {
        setOpen(true);
        setQuery("");
        setActiveIndex(0);
      } else if (
        visibleOptions.length > 0
      ) {
        setActiveIndex((index) =>
          event.key === "ArrowDown"
            ? Math.min(
                index + 1,
                visibleOptions.length - 1,
              )
            : index < 0
              ? visibleOptions.length - 1
              : Math.max(
                  index - 1,
                  0,
                ),
        );
      }

      return;
    }

    if (event.key === "Enter") {
      /*
       * Never submit the surrounding product form
       * when Enter is pressed inside this selector.
       */

      event.preventDefault();

      if (
        open &&
        visibleOptions[activeIndex]
      ) {
        choose(
          visibleOptions[activeIndex].id,
        );
      } else if (!open) {
        setOpen(true);
        setQuery("");
        setActiveIndex(-1);
      }
    }
  }

  /*
   * ============================================================
   * 08. CLICK OUTSIDE
   * ============================================================
   */

  useEffect(() => {
    function handleOutsidePointer(
      event: PointerEvent,
    ) {
      if (
        rootRef.current &&
        !rootRef.current.contains(
          event.target as Node,
        )
      ) {
        close();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsidePointer,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsidePointer,
      );
    };
  }, [close]);

  /*
   * ============================================================
   * 09. RENDER
   * ============================================================
   */

  return (
    <div
      ref={rootRef}
      className="relative min-w-0"
    >
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open &&
            visibleOptions[activeIndex]
              ? `${listId}-option-${activeIndex}`
              : undefined
          }
          value={
            open
              ? query
              : selectedLabel
          }
          placeholder={placeholder}
          onFocus={() => {
            setOpen(true);
            setQuery("");
            setActiveIndex(-1);
          }}
          onChange={(event) => {
            setQuery(
              event.target.value,
            );

            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={
            handleKeyDown
          }
          onBlur={(event) => {
            if (
              !rootRef.current?.contains(
                event.relatedTarget as
                  | Node
                  | null,
              )
            ) {
              close();
            }
          }}
          className="h-12 w-full rounded-xl border border-border bg-surface py-2 pl-11 pr-4 text-sm text-ink outline-none focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
        />
      </div>

      {open && !disabled && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
          <p className="border-b border-border px-3 py-2 text-xs text-muted">
            انتخاب فعلی:{" "}
            {selectedLabel}
          </p>

          <ul
            id={listId}
            role="listbox"
            aria-label={placeholder}
            className="max-h-64 overflow-y-auto p-1"
          >
            {visibleOptions.length ===
            0 ? (
              <li
                role="presentation"
                className="px-3 py-4 text-sm text-muted"
              >
                نتیجه‌ای پیدا نشد.
              </li>
            ) : (
              visibleOptions.map(
                (option, index) => (
                  <li
                    key={
                      option.id ||
                      "__empty"
                    }
                    role="presentation"
                  >
                    <button
                      id={`${listId}-option-${index}`}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      data-option-id={
                        option.id
                      }
                      aria-selected={
                        option.id ===
                        value
                      }
                      onMouseDown={(
                        event,
                      ) =>
                        event.preventDefault()
                      }
                      onClick={() =>
                        choose(
                          option.id,
                        )
                      }
                      className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-right text-sm text-ink hover:bg-canvas ${
                        index ===
                        activeIndex
                          ? "bg-canvas"
                          : ""
                      }`}
                    >
                      <span className="min-w-0 break-words">
                        {
                          option.label
                        }
                      </span>

                      {option.id ===
                        value && (
                        <Check
                          size={17}
                          className="shrink-0 text-brand"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                ),
              )
            )}
          </ul>

          {matchingOptions.length >
            MAX_VISIBLE_OPTIONS && (
            <p className="border-t border-border px-3 py-2 text-xs text-muted">
              از{" "}
              {matchingOptions.length}{" "}
              نتیجه، فقط{" "}
              {MAX_VISIBLE_OPTIONS}{" "}
              مورد نمایش داده
              شده است. جست‌وجو را
              دقیق‌تر کنید.
            </p>
          )}
        </div>
      )}
    </div>
  );
}