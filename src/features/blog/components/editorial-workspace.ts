"use client";

import type { EditorialDraft } from "./editorial-fields";
import type { EditorialKind } from "../schemas/editorial";

type View = { mode: "new" } | { mode: "edit"; id: string };

type Stored = {
  draft: EditorialDraft;
  file: File | null;
};

const PREFIX = "bardia:workspace:list:v1:editorial:";
const DB = "bardia-workspace-editorial-create-v1";
const STORE = "drafts";
const SESSION = "bardia:workspace:server-session:v1";

const idPattern = /^[A-Za-z0-9_-]{1,100}$/;

function sessionId(): string | null {
  try {
    const id = sessionStorage.getItem(SESSION);

    return id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
  } catch {
    return null;
  }
}

function key(kind: EditorialKind): string | null {
  const id = sessionId();

  return id ? `${id}:${kind}` : null;
}

function viewKey(kind: EditorialKind): string {
  return `${PREFIX}view:${kind}`;
}

export function readEditorialView(kind: EditorialKind): View | null {
  if (typeof window === "undefined" || !sessionId()) {
    return null;
  }

  try {
    const raw = sessionStorage.getItem(viewKey(kind));

    if (!raw || raw.length > 200) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;

      if (obj.mode === "new") {
        return { mode: "new" };
      }

      if (obj.mode === "edit" && typeof obj.id === "string" && idPattern.test(obj.id)) {
        return { mode: "edit", id: obj.id };
      }
    }
  } catch {
    // Storage disabled.
  }

  return null;
}

export function writeEditorialView(kind: EditorialKind, view: View | null): void {
  try {
    if (!sessionId() || !view) {
      sessionStorage.removeItem(viewKey(kind));
    } else {
      sessionStorage.setItem(viewKey(kind), JSON.stringify(view));
    }
  } catch {
    // Storage disabled.
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction<T>(
  kind: EditorialKind,
  mode: "read" | "write" | "delete",
  value?: Stored,
): Promise<T | null> {
  const currentKey = key(kind);

  if (!currentKey || typeof indexedDB === "undefined") {
    return null;
  }

  const db = await openDatabase();

  try {
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE, mode === "read" ? "readonly" : "readwrite");

      const store = tx.objectStore(STORE);

      const req =
        mode === "read"
          ? store.get(currentKey)
          : mode === "delete"
            ? store.delete(currentKey)
            : store.put(value, currentKey);

      let result: T | null = null;

      req.onsuccess = () => {
        result = mode === "read" ? (req.result as T | null) : null;
      };

      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

function validDraft(value: unknown): value is EditorialDraft {
  if (!value || typeof value !== "object") {
    return false;
  }

  const d = value as Record<string, unknown>;

  return (
    ["name", "slug", "bio", "avatar", "position"].every(
      (field) => typeof d[field] === "string" && (d[field] as string).length <= 3000,
    ) && typeof d.active === "boolean"
  );
}

export async function readEditorialDraft(kind: EditorialKind): Promise<Stored | null> {
  try {
    const value = await transaction<unknown>(kind, "read");

    if (!value || typeof value !== "object") {
      return null;
    }

    const stored = value as Record<string, unknown>;

    if (!validDraft(stored.draft)) {
      return null;
    }

    return {
      draft: stored.draft,
      file: stored.file instanceof File ? stored.file : null,
    };
  } catch {
    return null;
  }
}

let queue: Promise<unknown> = Promise.resolve();

export function saveEditorialDraft(
  kind: EditorialKind,
  draft: EditorialDraft,
  file: File | null,
): Promise<void> {
  const captured = {
    draft: { ...draft },
    file,
  };

  const task = queue
    .catch(() => {})
    .then(async () => {
      await transaction(kind, "write", captured);
    });

  queue = task;

  return task;
}

export async function clearEditorialDraft(kind: EditorialKind): Promise<void> {
  await queue.catch(() => {});

  try {
    await transaction(kind, "delete");
  } catch {
    // Best effort.
  }
}
