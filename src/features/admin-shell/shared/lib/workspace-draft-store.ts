/**
 * Auth-session-scoped create draft.
 *
 * Only this module accesses IndexedDB.
 * Browser storage is best-effort and never authoritative server state.
 */

import { clearWorkspaceListState } from "./workspace-list-state";

import type {
  ProductFormValues,
  ProductGalleryImage,
} from "@/features/products/shared/lib/product-form-mapper";

const SESSION_KEY = "bardia.workspace.session.v1";
const CREATE_ROUTE_KEY = "bardia.workspace.create-route.v1";
const COMPLETED_KEY = "bardia.workspace.product-create.completed.v1";

const DATABASE = "bardia-workspace-product-create-v1";
const STORE = "drafts";
const RECORD = "product:new";

const MAX_IMAGES = 65;
const MAX_IMAGE_BYTES = 150 * 1024 * 1024;

function sessionId(): string | null {
  if (typeof window === "undefined") return null;

  try {
    let id = sessionStorage.getItem(SESSION_KEY);

    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }

    return id;
  } catch {
    return null;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    const request = indexedDB.open(DATABASE, 1);

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Storage blocked"));
  });
}

async function transaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();

  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));

      let result: T;

      request.onsuccess = () => {
        result = request.result;
      };

      request.onerror = () => reject(request.error);
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

function allImages(form: ProductFormValues): ProductGalleryImage[] {
  return [...form.images, ...form.variants.flatMap((variant) => variant.images)];
}

function snapshot(form: ProductFormValues): ProductFormValues {
  function image(value: ProductGalleryImage): ProductGalleryImage {
    if (value.kind === "stored") return value;

    // Object URLs cannot survive a refresh.
    // IndexedDB can preserve the original File.
    return {
      ...value,
      previewUrl: "",
      uploadStatus: value.uploadedId ? "uploaded" : "pending",
      error: null,
    };
  }

  return {
    ...form,
    images: form.images.map(image),
    variants: form.variants.map((variant) => ({
      ...variant,
      images: variant.images.map(image),
    })),
  };
}

function validForm(value: unknown): value is ProductFormValues {
  if (!value || typeof value !== "object") {
    return false;
  }

  const form = value as Partial<ProductFormValues>;

  if (
    typeof form.name !== "string" ||
    typeof form.description !== "string" ||
    typeof form.category_id !== "string" ||
    !Array.isArray(form.images) ||
    !Array.isArray(form.variants) ||
    form.variants.length > 64
  ) {
    return false;
  }

  const images = allImages(form as ProductFormValues);

  if (images.length > MAX_IMAGES) {
    return false;
  }

  return images.every(
    (image) =>
      image &&
      ((image.kind === "stored" && typeof image.id === "string") ||
        (image.kind === "local" && typeof File !== "undefined" && image.file instanceof File)),
  );
}

/**
 * Serialize writes to prevent an older state
 * from overwriting a newer draft.
 */
let writeQueue: Promise<unknown> = Promise.resolve();

export function saveProductCreateDraft(form: ProductFormValues): Promise<boolean> {
  const id = sessionId();

  if (!id || !validForm(form)) {
    return Promise.resolve(false);
  }

  const images = allImages(form);

  const size = images.reduce(
    (total, image) => total + (image.kind === "local" ? image.file.size : 0),
    0,
  );

  if (size > MAX_IMAGE_BYTES) {
    return Promise.resolve(false);
  }

  const data = snapshot(form);

  try {
    sessionStorage.removeItem(COMPLETED_KEY);
  } catch {
    // Restricted storage.
  }

  const task = writeQueue
    .catch(() => undefined)
    .then(async () => {
      if (sessionId() !== id) {
        return false;
      }

      await transaction("readwrite", (store) =>
        store.put(
          {
            session: id,
            form: data,
          },
          RECORD,
        ),
      );

      return true;
    })
    .catch(() => false);

  writeQueue = task;

  return task;
}

export async function readProductCreateDraft(): Promise<ProductFormValues | null> {
  const id = sessionId();

  if (!id) return null;

  try {
    if (sessionStorage.getItem(COMPLETED_KEY) === id) {
      return null;
    }
  } catch {
    // Restricted storage.
  }

  await writeQueue.catch(() => undefined);

  try {
    const record = await transaction<unknown>("readonly", (store) => store.get(RECORD));

    if (!record || typeof record !== "object") {
      return null;
    }

    const data = record as {
      session?: unknown;
      form?: unknown;
    };

    if (data.session !== id || !validForm(data.form)) {
      return null;
    }

    const form = data.form;

    const hydrateImage = (image: ProductGalleryImage): ProductGalleryImage => {
      if (image.kind !== "local") {
        return image;
      }

      return {
        ...image,
        previewUrl: URL.createObjectURL(image.file),
      };
    };

    return {
      ...form,
      images: form.images.map(hydrateImage),
      variants: form.variants.map((variant) => ({
        ...variant,
        images: variant.images.map(hydrateImage),
      })),
    };
  } catch {
    return null;
  }
}

export async function clearProductCreateDraft(): Promise<void> {
  try {
    const id = sessionId();

    if (id) {
      sessionStorage.setItem(COMPLETED_KEY, id);
    }
  } catch {
    // Restricted storage.
  }

  try {
    await writeQueue.catch(() => undefined);

    await transaction("readwrite", (store) => store.delete(RECORD));
  } catch {
    // Completed session marker prevents stale restoration.
  }

  try {
    sessionStorage.removeItem(CREATE_ROUTE_KEY);
  } catch {
    // Restricted storage.
  }
}

export function rememberWorkspaceCreateRoute(path: string): void {
  if (path !== "/products/new" || !sessionId()) {
    return;
  }

  try {
    sessionStorage.setItem(CREATE_ROUTE_KEY, path);
  } catch {
    // Restricted storage.
  }
}

export function forgetWorkspaceCreateRoute(): void {
  try {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(CREATE_ROUTE_KEY);
    }
  } catch {
    // Restricted browser storage.
  }
}

export function getWorkspaceCreateRoute(href: string): string | null {
  if (href !== "/products" || !sessionId()) {
    return null;
  }

  try {
    return sessionStorage.getItem(CREATE_ROUTE_KEY) === "/products/new" ? "/products/new" : null;
  } catch {
    return null;
  }
}

/**
 * Called only at confirmed authentication boundaries.
 */
export function clearWorkspaceDraftSession(): void {
  try {
    if (typeof indexedDB !== "undefined") {
      indexedDB.deleteDatabase("bardia-workspace-editorial-create-v1");
    }
  } catch {
    // Browser storage can be restricted.
  }
  clearWorkspaceListState();

  // Clear only known workspace and blog recovery keys.
  // Do not touch unrelated browser preferences.
  try {
    const sessionPrefixes = ["bardia.blog.job.v1:"];

    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);

      if (key && sessionPrefixes.some((prefix) => key.startsWith(prefix))) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Restricted browser storage.
  }

  try {
    const localPrefixes = ["frant:article-edit:v1:", "bardia:blog:generation:reference-"];

    // Clear an unfinished inventory lot only when
    // an authenticated workspace session is ended.
    localStorage.removeItem("bardia:workspace:inventory-create:v1");

    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);

      if (
        key &&
        (key === "bardia:blog:generation:form:v3" ||
          localPrefixes.some((prefix) => key.startsWith(prefix)))
      ) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Restricted browser storage.
  }

  try {
    indexedDB.deleteDatabase("bardia-blog-generation-private-media-v1");
  } catch {
    // Browser storage unavailable.
  }

  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(CREATE_ROUTE_KEY);
    sessionStorage.removeItem(COMPLETED_KEY);

    sessionStorage.removeItem("bardia:workspace:inventory-create:v1");
  } catch {
    // Restricted storage.
  }

  writeQueue = Promise.resolve();

  try {
    // Invalidating the session prevents old draft reads.
    // Database deletion additionally releases local storage.
    indexedDB.deleteDatabase(DATABASE);
  } catch {
    // Storage unavailable.
  }
}
