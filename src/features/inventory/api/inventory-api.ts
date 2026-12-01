import { z } from "zod";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

import {
  inventoryLotsFiltersSchema,
  inventoryLotsResponseSchema,
  inventoryLotSchema,
  createInventoryLotInputSchema,
  updateInventoryLotInputSchema,
  adjustInventoryLotInputSchema,
  inventoryAdjustmentResponseSchema,
  type InventoryLotsFilters,
  type InventoryLotsResponse,
  type InventoryLot,
  type CreateInventoryLotInput,
  type UpdateInventoryLotInput,
  type AdjustInventoryLotInput,
  type InventoryAdjustmentResponse,
} from "../schemas/inventory-schema";

/*
 * ==================================================
 * 01. VALIDATE SERVER RESPONSES
 * ==================================================
 */

function validateInventoryResponse<
  TSchema extends z.ZodType,
>(
  response: unknown,
  schema: TSchema,
): z.output<TSchema> {
  const parsed =
    schema.safeParse(response);

  if (!parsed.success) {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message:
        "ساختار پاسخ سرور انبار معتبر نیست.",
    });
  }

  return parsed.data;
}

/*
 * ==================================================
 * 02. VALIDATE LOT IDENTIFIER
 * ==================================================
 */

function getInventoryLotPath(
  lotId: string,
): string {
  const id = z.uuid().parse(lotId);

  return (
    `/api/admin/inventory/lots/` +
    encodeURIComponent(id)
  );
}

/*
 * ==================================================
 * 03. BUILD INVENTORY LIST URL
 * ==================================================
 */

export function buildInventoryLotsApiUrl(
  filters: InventoryLotsFilters = {},
): string {
  const input =
    inventoryLotsFiltersSchema.parse(
      filters,
    );

  const params =
    new URLSearchParams();

  if (input.variant_id !== undefined) {
    params.set(
      "variant_id",
      input.variant_id,
    );
  }

  if (input.page !== undefined) {
    params.set(
      "page",
      String(input.page),
    );
  }

  if (input.limit !== undefined) {
    params.set(
      "limit",
      String(input.limit),
    );
  }

  if (input.sort !== undefined) {
    params.set(
      "sort",
      input.sort,
    );
  }

  if (input.expiry !== undefined) {
    params.set(
      "expiry",
      input.expiry,
    );
  }

  const query = params.toString();

  return query
    ? `/api/admin/inventory/lots?${query}`
    : "/api/admin/inventory/lots";
}

/*
 * ==================================================
 * 04. GET INVENTORY LOTS
 * ==================================================
 *
 * Uses browserApi with no-store.
 *
 * Supports AbortSignal to cancel outdated
 * requests when filters change.
 */

export async function getInventoryLots(
  filters: InventoryLotsFilters = {},
  signal?: AbortSignal,
): Promise<InventoryLotsResponse> {
  const response =
    await browserApi<unknown>(
      buildInventoryLotsApiUrl(filters),
      {
        method: "GET",
        signal,
      },
    );

  return validateInventoryResponse(
    response,
    inventoryLotsResponseSchema,
  );
}

/*
 * ==================================================
 * 05. CREATE NEW LOT
 * ==================================================
 *
 * This operation has no operation_id.
 *
 * Never automatically retry when the result
 * is unknown.
 */

export async function createInventoryLot(
  input: CreateInventoryLotInput,
): Promise<InventoryLot> {
  const payload =
    createInventoryLotInputSchema.parse(
      input,
    );

  const response =
    await browserApi<unknown>(
      "/api/admin/inventory/lots",
      {
        method: "POST",
        json: payload,
      },
    );

  return validateInventoryResponse(
    response,
    inventoryLotSchema,
  );
}

/*
 * ==================================================
 * 06. UPDATE LOT METADATA
 * ==================================================
 *
 * Changes:
 * - batch_code
 * - expires_on
 * - sellable
 *
 * Does not change physical quantity.
 *
 * PUT has no idempotency key.
 */

export async function updateInventoryLot(
  lotId: string,
  input: UpdateInventoryLotInput,
): Promise<InventoryLot> {
  const path =
    getInventoryLotPath(lotId);

  const payload =
    updateInventoryLotInputSchema.parse(
      input,
    );

  const response =
    await browserApi<unknown>(
      path,
      {
        method: "PUT",
        json: payload,
      },
    );

  return validateInventoryResponse(
    response,
    inventoryLotSchema,
  );
}

/*
 * ==================================================
 * 07. ADJUST PHYSICAL INVENTORY
 * ==================================================
 *
 * The UI is responsible for generating
 * and preserving the operation_id.
 *
 * This function never generates a new key.
 *
 * A retry must pass the EXACT same payload.
 */

export async function adjustInventoryLot(
  lotId: string,
  input: AdjustInventoryLotInput,
): Promise<InventoryAdjustmentResponse> {
  const path =
    getInventoryLotPath(lotId);

  const payload =
    adjustInventoryLotInputSchema.parse(
      input,
    );

  const response =
    await browserApi<unknown>(
      `${path}/adjust`,
      {
        method: "POST",
        json: payload,
      },
    );

  return validateInventoryResponse(
    response,
    inventoryAdjustmentResponseSchema,
  );
}