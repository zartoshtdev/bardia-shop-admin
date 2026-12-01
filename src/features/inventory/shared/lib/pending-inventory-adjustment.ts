import { z } from "zod";

import {
  adjustInventoryLotInputSchema,
  type AdjustInventoryLotInput,
} from "../../schemas/inventory-schema";

/*
 * ==================================================
 * 01. STORAGE CONFIGURATION
 * ==================================================
 *
 * Storage is scoped to the current browser
 * origin and the concrete inventory lot ID.
 *
 * No access tokens are stored here.
 */

const STORAGE_PREFIX =
  "admin:inventory:pending-adjustment:v1";

/*
 * ==================================================
 * 02. PERSISTED RECORD SCHEMA
 * ==================================================
 */

const pendingAdjustmentSchema =
  z
    .object({
      version: z.literal(1),

      lot_id: z.uuid(),

      payload:
        adjustInventoryLotInputSchema,

      created_at:
        z.iso.datetime({
          offset: true,
        }),
    })
    .strict();

export type PendingInventoryAdjustment =
  z.infer<
    typeof pendingAdjustmentSchema
  >;

/*
 * ==================================================
 * 03. STORAGE KEY
 * ==================================================
 */

export function getPendingAdjustmentKey(
  lotId: string,
): string {
  const id = z.uuid().parse(lotId);

  return `${STORAGE_PREFIX}:${id}`;
}

/*
 * ==================================================
 * 04. READ PENDING ADJUSTMENT
 * ==================================================
 *
 * Invalid stored data must not be silently
 * ignored because doing so could cause a
 * new operation_id to be generated.
 */

export function readPendingAdjustment(
  lotId: string,
): PendingInventoryAdjustment | null {
  const key =
    getPendingAdjustmentKey(lotId);

  const raw =
    window.localStorage.getItem(key);

  if (raw === null) {
    return null;
  }

  const parsedJson: unknown =
    JSON.parse(raw);

  const parsed =
    pendingAdjustmentSchema.safeParse(
      parsedJson,
    );

  if (
    !parsed.success ||
    parsed.data.lot_id !== lotId
  ) {
    throw new Error(
      "Saved inventory operation is invalid.",
    );
  }

  return parsed.data;
}

/*
 * ==================================================
 * 05. PERSIST NEW OPERATION
 * ==================================================
 *
 * Persist BEFORE sending the HTTP request.
 *
 * Never overwrite another pending operation
 * for the same lot.
 */

export function savePendingAdjustment(
  lotId: string,
  payload: AdjustInventoryLotInput,
): PendingInventoryAdjustment {
  const existing =
    readPendingAdjustment(lotId);

  if (existing) {
    throw new Error(
      "Another adjustment is pending.",
    );
  }

  const record =
    pendingAdjustmentSchema.parse({
      version: 1,

      lot_id: lotId,

      payload,

      created_at:
        new Date().toISOString(),
    });

  const key =
    getPendingAdjustmentKey(lotId);

  window.localStorage.setItem(
    key,
    JSON.stringify(record),
  );

  /*
   * Verify that persistence succeeded.
   *
   * Do not submit if the operation cannot
   * be recovered after page reload.
   */

  const persisted =
    readPendingAdjustment(lotId);

  if (
    !persisted ||
    persisted.payload.operation_id !==
      record.payload.operation_id
  ) {
    throw new Error(
      "Inventory operation was not persisted.",
    );
  }

  return persisted;
}

/*
 * ==================================================
 * 06. REMOVE RESOLVED OPERATION
 * ==================================================
 *
 * Only remove the exact operation which
 * has been resolved.
 */

export function clearPendingAdjustment(
  lotId: string,
  operationId: string,
): void {
  const current =
    readPendingAdjustment(lotId);

  if (!current) {
    return;
  }

  if (
    current.payload.operation_id !==
    operationId
  ) {
    throw new Error(
      "Pending operation ID mismatch.",
    );
  }

  window.localStorage.removeItem(
    getPendingAdjustmentKey(lotId),
  );
}