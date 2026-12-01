/**
 * Session-scoped inventory lot creation memory.
 *
 * Product details are NEVER persisted as authoritative data.
 * Product details must be fetched again from the server.
 */

export type InventoryPickerMemory = {
  draft: string;
  submitted: string | null;
  page: number;
};

export type InventoryLotMemory = {
  productId: string | null;
  variantId: string;
  batchCode: string;
  expiresOn: string;
  quantityText: string;
  sellable: boolean;
  reason: string;
  expiredAccepted: boolean;
  picker: InventoryPickerMemory;
  status: "editing" | "pending";
};

const KEY = "bardia:workspace:inventory-create:v1";

const idPattern = /^[A-Za-z0-9_-]{1,100}$/;

export function emptyInventoryPicker(): InventoryPickerMemory {
  return {
    draft: "",
    submitted: null,
    page: 1,
  };
}

function valid(data: unknown): data is InventoryLotMemory {
  if (!data || typeof data !== "object") {
    return false;
  }

  const d = data as Partial<InventoryLotMemory>;

  const p = d.picker;

  return (
    (d.productId === null || (typeof d.productId === "string" && idPattern.test(d.productId))) &&
    typeof d.variantId === "string" &&
    d.variantId.length <= 100 &&
    typeof d.batchCode === "string" &&
    d.batchCode.length <= 100 &&
    typeof d.expiresOn === "string" &&
    d.expiresOn.length <= 30 &&
    typeof d.quantityText === "string" &&
    d.quantityText.length <= 100 &&
    typeof d.sellable === "boolean" &&
    typeof d.reason === "string" &&
    d.reason.length <= 1000 &&
    typeof d.expiredAccepted === "boolean" &&
    (d.status === "editing" || d.status === "pending") &&
    !!p &&
    typeof p.draft === "string" &&
    p.draft.length <= 200 &&
    (p.submitted === null || (typeof p.submitted === "string" && p.submitted.length <= 200)) &&
    Number.isInteger(p.page) &&
    p.page >= 1 &&
    p.page <= 10000
  );
}

export function readInventoryLotMemory(): InventoryLotMemory | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    // Prefer the persistent copy so refresh recovery
    // does not depend on sessionStorage surviving.
    //
    // The session copy remains a fallback if the
    // browser blocks persistent storage.
    let raw: string | null = null;

    try {
      raw = localStorage.getItem(KEY);
    } catch {
      // Persistent storage may be restricted.
    }

    if (!raw) {
      try {
        raw = sessionStorage.getItem(KEY);
      } catch {
        return null;
      }
    }

    if (!raw || raw.length > 12000) {
      return null;
    }

    const entry: unknown = JSON.parse(raw);

    if (!entry || typeof entry !== "object") {
      return null;
    }

    const value = entry as {
      session?: unknown;
      data?: unknown;
    };

    // sessionStorage already scopes this draft
    // to the current browser tab.
    //
    // A refreshed workspace session marker must
    // not invalidate an unfinished lot form.
    //
    // Authentication logout explicitly removes
    // this storage key.
    return valid(value.data) ? value.data : null;
  } catch {
    return null;
  }
}

export function writeInventoryLotMemory(data: InventoryLotMemory): boolean {
  if (typeof window === "undefined" || !valid(data)) {
    return false;
  }

  try {
    const serialized = JSON.stringify({
      data,
    });

    let stored = false;

    // Persistent backup is written synchronously.
    // This completes before a page refresh can
    // destroy the current React component.
    try {
      localStorage.setItem(KEY, serialized);

      stored = true;
    } catch {
      // Storage can be disabled or full.
    }

    try {
      sessionStorage.setItem(KEY, serialized);

      stored = true;
    } catch {
      // The persistent backup may still be available.
    }

    return stored;
  } catch {
    return false;
  }
}

/**
 * Pending POST state must survive a refresh.
 *
 * This is not proof that the server committed
 * the operation.
 */
export function markInventoryLotPending(pending: boolean): boolean {
  const saved = readInventoryLotMemory();

  return saved
    ? writeInventoryLotMemory({
        ...saved,
        status: pending ? "pending" : "editing",
      })
    : false;
}

export function clearInventoryLotMemory(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Restricted browser storage.
  }

  try {
    localStorage.removeItem(KEY);
  } catch {
    // Restricted browser storage.
  }
}
