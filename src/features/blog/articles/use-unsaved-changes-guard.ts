"use client";

import { useEffect } from "react";

/**
 * Native browser protection for refresh,
 * tab closing and leaving the application.
 *
 * Internal navigation is handled separately
 * by the shared custom dialog hook.
 */
export function useUnsavedChangesGuard(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) {
      return;
    }

    const guard = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", guard);

    return () => {
      window.removeEventListener("beforeunload", guard);
    };
  }, [unsaved]);
}
