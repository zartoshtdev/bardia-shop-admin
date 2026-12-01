"use client";

import { useCallback, useEffect, useState } from "react";

const FIVE_MINUTES = 5 * 60 * 1000;

const keyFor = (scope: string) => `bardia:blog:recent-draft:v1:${encodeURIComponent(scope)}`;

type Recent = {
  articleId: string;
  completedAt: number;
  expiresAt: number;
};

function load(scope: string): Recent | null {
  try {
    const key = keyFor(scope);
    const raw = window.localStorage.getItem(key);

    if (!raw) return null;

    const data: unknown = JSON.parse(raw);

    if (!data || typeof data !== "object") {
      return null;
    }

    const record = data as Partial<Recent>;

    if (
      typeof record.articleId !== "string" ||
      typeof record.completedAt !== "number" ||
      !Number.isFinite(record.completedAt) ||
      typeof record.expiresAt !== "number" ||
      !Number.isFinite(record.expiresAt)
    ) {
      return null;
    }

    if (record.expiresAt <= Date.now()) {
      if (window.localStorage.getItem(key) === raw) {
        window.localStorage.removeItem(key);
      }

      return null;
    }

    return record as Recent;
  } catch {
    return null;
  }
}

export function useLastGeneratedDraft(scope: string) {
  const [latest, setLatest] = useState<Recent | null>(null);

  // Restore after refresh or returning to this page.
  useEffect(() => {
    const key = keyFor(scope);

    const sync = () => {
      setLatest(load(scope));
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        sync();
      }
    };

    sync();

    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
    };
  }, [scope]);

  // Expire the link exactly five minutes after completion.
  useEffect(() => {
    if (!latest) return;

    const timeout = window.setTimeout(
      () => {
        setLatest((current) => {
          if (current?.articleId !== latest.articleId || current.expiresAt !== latest.expiresAt) {
            return current;
          }

          return load(scope);
        });
      },
      Math.max(0, latest.expiresAt - Date.now()) + 25,
    );

    return () => window.clearTimeout(timeout);
  }, [latest, scope]);

  const rememberDraft = useCallback(
    (articleId: string, updatedAt?: string | null) => {
      const now = Date.now();

      const serverTime = updatedAt ? Date.parse(updatedAt) : Number.NaN;

      const completedAt =
        Number.isFinite(serverTime) && serverTime <= now + 60_000 ? serverTime : now;

      const candidate: Recent = {
        articleId,
        completedAt,
        expiresAt: completedAt + FIVE_MINUTES,
      };

      // An old completed job must not replace a newer draft.
      if (candidate.expiresAt <= now) return;

      const previous = load(scope);

      if (previous && previous.completedAt > candidate.completedAt) {
        setLatest(previous);
        return;
      }

      try {
        window.localStorage.setItem(keyFor(scope), JSON.stringify(candidate));
      } catch {
        // Keep it visible in the current tab
        // even when browser storage is unavailable.
      }

      setLatest(candidate);
    },
    [scope],
  );

  return {
    draftId: latest?.articleId ?? null,
    rememberDraft,
  };
}
