/**
 * Browser-local, non-expiring generation form draft.
 * Independent from job recovery and the recent-article link.
 */

export const GENERATION_FORM_KEY = "bardia:blog:generation:form:v3";

export type SavedFields = Record<string, unknown>;

export function readGenerationForm(): SavedFields | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(GENERATION_FORM_KEY);

    if (!raw) return null;

    const record: unknown = JSON.parse(raw);

    if (!record || typeof record !== "object" || Array.isArray(record)) {
      return null;
    }

    const value = record as {
      version?: unknown;
      fields?: unknown;
    };

    if (
      value.version !== 1 ||
      !value.fields ||
      typeof value.fields !== "object" ||
      Array.isArray(value.fields)
    ) {
      return null;
    }

    return value.fields as SavedFields;
  } catch {
    return null;
  }
}

export function writeGenerationForm(fields: SavedFields): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(
      GENERATION_FORM_KEY,
      JSON.stringify({
        version: 1,
        fields,
      }),
    );

    return true;
  } catch {
    return false;
  }
}

export function clearGenerationForm(): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.removeItem(GENERATION_FORM_KEY);

    // Only explicit clearing removes the stored search texts.
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);

      if (key?.startsWith("bardia:blog:generation:reference-")) {
        window.localStorage.removeItem(key);
      }
    }

    window.dispatchEvent(new Event("bardia-generation-clear-form"));
    return true;
  } catch {
    return false;
  }
}

const IMAGE_DATABASE = "bardia-blog-generation-private-media-v1";

const IMAGE_STORE = "draft-files";
const IMAGE_KEY = "featured-image";

function openImageDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let settled = false;

    const finish = (db: IDBDatabase | null) => {
      if (settled) {
        db?.close();
        return;
      }

      settled = true;
      resolve(db);
    };

    try {
      const request = indexedDB.open(IMAGE_DATABASE, 1);

      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(IMAGE_STORE)) {
          request.result.createObjectStore(IMAGE_STORE);
        }
      };

      request.onsuccess = () => finish(request.result);
      request.onerror = () => finish(null);
      request.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });
}

export async function storeGenerationImage(file: File | null): Promise<boolean> {
  const db = await openImageDatabase();

  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IMAGE_STORE, "readwrite");

      const store = tx.objectStore(IMAGE_STORE);

      if (file) {
        store.put(file, IMAGE_KEY);
      } else {
        store.delete(IMAGE_KEY);
      }

      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };

      tx.onerror = () => {
        db.close();
        resolve(false);
      };

      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function readGenerationImage(): Promise<File | null> {
  const db = await openImageDatabase();

  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IMAGE_STORE, "readonly");

      const request = tx.objectStore(IMAGE_STORE).get(IMAGE_KEY);

      request.onsuccess = () => {
        const result: unknown = request.result;

        if (typeof File !== "undefined" && result instanceof File) {
          resolve(result);
        } else {
          resolve(null);
        }
      };

      request.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
      tx.onabort = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}
