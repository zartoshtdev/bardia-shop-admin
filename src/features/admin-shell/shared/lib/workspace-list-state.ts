"use client";

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";

const PREFIX = "bardia:workspace:list:v1:";
const MAX_LENGTH = 4096;

type Primitive = string | number | boolean | null;

/**
 * Accept only plain, shallow data matching the
 * original state shape.
 *
 * This prevents arbitrary persisted JSON from
 * becoming trusted application state.
 */
function isCompatible(value: unknown, initial: unknown): boolean {
  if (typeof initial === "string" || typeof initial === "number" || typeof initial === "boolean") {
    if (typeof value !== typeof initial) {
      return false;
    }

    if (typeof value === "string") {
      return value.length <= 300;
    }

    if (typeof value === "number") {
      return Number.isFinite(value) && value >= 0 && value <= 100000;
    }

    return true;
  }

  if (initial === null) {
    return value === null;
  }

  if (
    !initial ||
    typeof initial !== "object" ||
    Array.isArray(initial) ||
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const expected = initial as Record<string, Primitive>;
  const actual = value as Record<string, unknown>;

  const expectedKeys = Object.keys(expected);
  const actualKeys = Object.keys(actual);

  if (expectedKeys.length > 20 || expectedKeys.length !== actualKeys.length) {
    return false;
  }

  return expectedKeys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(actual, key) && isCompatible(actual[key], expected[key]),
  );
}

function readState<T>(scope: string, initial: T): T {
  try {
    const raw = window.sessionStorage.getItem(PREFIX + scope);

    if (!raw || raw.length > MAX_LENGTH) {
      return initial;
    }

    const value: unknown = JSON.parse(raw);

    return isCompatible(value, initial) ? (value as T) : initial;
  } catch {
    return initial;
  }
}

/**
 * A small hook for non-sensitive list UI state.
 *
 * - Refresh safe
 * - Session-scoped
 * - No server data caching
 * - No dependency on a global state manager
 * - Restores only after hydration
 */
type ScopedState<T> = {
  scope: string;
  value: T;
  hydrated: boolean;
};

/**
 * Session-scoped state for small, non-sensitive list controls.
 *
 * The saved value is tagged with its scope.
 * This prevents an old section from overwriting
 * another section during a fast route change.
 */
export function useWorkspaceListState<T>(
  scope: string,
  initial: T,
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<ScopedState<T>>(() => ({
    scope,
    value: initial,
    hydrated: false,
  }));

  /**
   * Restore the new scope after mounting.
   *
   * Never persist a previous scope's state
   * into the destination scope.
   */
  useEffect(() => {
    const restored = readState(scope, initial);

    setState({
      scope,
      value: restored,
      hydrated: true,
    });
  }, [scope]);

  /**
   * Save only a fully restored value belonging
   * to the currently active scope.
   */
  useEffect(() => {
    if (!state.hydrated || state.scope !== scope) {
      return;
    }

    try {
      const serialized = JSON.stringify(state.value);

      if (serialized === undefined || serialized.length > MAX_LENGTH) {
        return;
      }

      window.sessionStorage.setItem(PREFIX + scope, serialized);
    } catch {
      // Browser storage is best-effort.
    }
  }, [scope, state]);

  /**
   * Consumers may update state normally,
   * including functional state updates.
   */
  const setValue = useCallback<Dispatch<SetStateAction<T>>>(
    (action) => {
      setState((current) => {
        const previous = current.scope === scope ? current.value : initial;

        const next = typeof action === "function" ? (action as (value: T) => T)(previous) : action;

        return {
          scope,
          value: next,
          hydrated: true,
        };
      });
    },
    [scope, initial],
  );

  /**
   * While switching scopes, expose the new
   * section's defaults, never the previous
   * section's values.
   */
  return [state.scope === scope ? state.value : initial, setValue];
}
/**
 * Used at confirmed authentication boundaries.
 */
export function clearWorkspaceListState(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    for (let index = window.sessionStorage.length - 1; index >= 0; index--) {
      const key = window.sessionStorage.key(index);

      if (key?.startsWith(PREFIX)) {
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Storage can be unavailable.
  }
}
