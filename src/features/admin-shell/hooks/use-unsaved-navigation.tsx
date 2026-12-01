"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";

/**
 * One custom confirmation mechanism for unsaved
 * changes during supported internal navigation.
 *
 * Refresh, tab close and external navigation remain
 * the browser's responsibility.
 *
 * This hook does not replace server validation,
 * mutation result handling or existing toasts.
 */

type DiscardHandler = () => void;

export function useUnsavedNavigation(dirty: boolean, onDiscard?: DiscardHandler) {
  const router = useRouter();

  const dialogRef = useRef<HTMLDialogElement>(null);

  const discardRef = useRef(onDiscard);
  discardRef.current = onDiscard;

  const INLINE_CLOSE = "__workspace_inline_close__";

  const [pending, setPending] = useState<string | null>(null);

  /**
   * Open only after React mounts the dialog.
   */
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (pending !== null && !dialog.open) {
      dialog.showModal();
    }

    if (pending === null && dialog.open) {
      dialog.close();
    }
  }, [pending]);

  /**
   * Programmatic navigation from forms.
   */
  const requestNavigation = useCallback(
    (href: string) => {
      if (!href.startsWith("/") || href.startsWith("//")) {
        return;
      }

      if (!dirty) {
        router.push(href);
        return;
      }

      setPending(href);
    },
    [dirty, router],
  );

  /**
   * Closing an editor rendered inside its list page
   * must not navigate to the same URL.
   *
   * The existing onDiscard callback performs
   * the actual inline close after confirmation.
   */
  const requestClose = useCallback(() => {
    if (!dirty) {
      discardRef.current?.();
      return;
    }

    setPending(INLINE_CLOSE);
  }, [dirty]);

  /**
   * Capture normal internal link clicks before
   * Next.js processes them.
   *
   * Preserve modified clicks, downloads,
   * new tabs and same-page anchors.
   */
  useEffect(() => {
    if (!dirty) {
      return;
    }

    function intercept(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      if (!(event.target instanceof Element)) {
        return;
      }

      const link = event.target.closest("a[href]") as HTMLAnchorElement | null;

      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self") ||
        link.origin !== window.location.origin
      ) {
        return;
      }

      const current = window.location.pathname + window.location.search;

      const next = link.pathname + link.search;

      if (next === current) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      setPending(next + link.hash);
    }

    document.addEventListener("click", intercept, true);

    return () => {
      document.removeEventListener("click", intercept, true);
    };
  }, [dirty]);

  function cancel() {
    setPending(null);
  }

  function discardAndNavigate() {
    if (pending === null) {
      return;
    }

    const destination = pending;

    try {
      discardRef.current?.();
    } catch {
      // If cleanup fails, do not silently navigate.
      cancel();
      return;
    }

    setPending(null);

    if (destination !== INLINE_CLOSE) {
      router.push(destination);
    }
  }

  const dialog = (
    <dialog
      ref={dialogRef}
      aria-labelledby="workspace-unsaved-title"
      aria-describedby="workspace-unsaved-description"
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      onClose={cancel}
      className="m-auto w-[min(440px,calc(100vw-32px))] max-w-none rounded-2xl border border-border bg-surface p-0 text-ink shadow-xl backdrop:bg-black/50"
    >
      <div dir="rtl" className="space-y-5 p-6">
        <div className="space-y-2">
          <h2 id="workspace-unsaved-title" className="text-lg font-bold text-ink">
            تغییرات ذخیره نشده‌اند
          </h2>

          <p id="workspace-unsaved-description" className="text-sm leading-7 text-muted">
            تغییراتی در این صفحه ایجاد کرده‌اید که هنوز در سرور ذخیره نشده‌اند. اگر خارج شوید، این
            تغییرات کنار گذاشته خواهند شد.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <button
            type="button"
            onClick={cancel}
            className="min-h-11 flex-1 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
          >
            ادامه ویرایش
          </button>

          <button
            type="button"
            onClick={discardAndNavigate}
            className="min-h-11 flex-1 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-red-600"
          >
            خروج بدون ذخیره
          </button>
        </div>
      </div>
    </dialog>
  );

  return {
    requestNavigation,
    requestClose,
    dialog,
  };
}
