import { z } from "zod";

import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

import {
  inventoryMovementsResponseSchema,
  type InventoryMovementsResponse,
} from "../schemas/inventory-schema";

import {
  inventoryAuditResponseSchema,
  inventoryHistoryFiltersSchema,
  type InventoryAuditResponse,
  type InventoryHistoryFilters,
} from "../schemas/inventory-history-schema";

/*
 * ==================================================
 * 01. RESPONSE VALIDATION
 * ==================================================
 */

function validateResponse<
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
        "ساختار پاسخ تاریخچه انبار معتبر نیست.",
    });
  }

  return parsed.data;
}

/*
 * ==================================================
 * 02. BUILD PAGINATION PARAMETERS
 * ==================================================
 */

function buildBaseParams(
  filters: InventoryHistoryFilters,
): URLSearchParams {
  const valid =
    inventoryHistoryFiltersSchema.parse(
      filters,
    );

  return new URLSearchParams({
    page: String(valid.page),

    limit: String(valid.limit),

    sort: valid.sort,
  });
}

/*
 * ==================================================
 * 03. BUILD MOVEMENTS API URL
 * ==================================================
 */

export function buildMovementsApiUrl(
  filters: InventoryHistoryFilters,
): string {
  const valid =
    inventoryHistoryFiltersSchema.parse(
      filters,
    );

  const params =
    buildBaseParams(valid);

  if (valid.lot_id) {
    params.set(
      "lot_id",
      valid.lot_id,
    );
  }

  return (
    "/api/admin/inventory/movements?" +
    params.toString()
  );
}

/*
 * ==================================================
 * 04. GET PHYSICAL STOCK MOVEMENTS
 * ==================================================
 *
 * Shows actual changes to on_hand.
 *
 * Reservations and pending-order
 * commitments are not stock movements.
 */

export async function getInventoryMovements(
  filters: InventoryHistoryFilters,
  signal?: AbortSignal,
): Promise<InventoryMovementsResponse> {
  const response =
    await browserApi<unknown>(
      buildMovementsApiUrl(filters),
      {
        method: "GET",
        signal,
      },
    );

  return validateResponse(
    response,
    inventoryMovementsResponseSchema,
  );
}

/*
 * ==================================================
 * 05. BUILD AUDIT API URL
 * ==================================================
 *
 * The Next.js project already has:
 *
 * GET /api/admin/audit
 *
 * For inventory audit:
 *
 * entity=lot
 *
 * For a specific lot:
 *
 * entity_id=LOT_UUID
 */

export function buildInventoryAuditApiUrl(
  filters: InventoryHistoryFilters,
): string {
  const valid =
    inventoryHistoryFiltersSchema.parse(
      filters,
    );

  const params =
    buildBaseParams(valid);

  params.set(
    "entity",
    "lot",
  );

  if (valid.lot_id) {
    params.set(
      "entity_id",
      valid.lot_id,
    );
  }

  return (
    "/api/admin/audit?" +
    params.toString()
  );
}

/*
 * ==================================================
 * 06. GET INVENTORY AUDIT
 * ==================================================
 *
 * Audit is separate from stock movements.
 *
 * It includes administrative actions such as:
 *
 * lot.created
 * lot.updated
 * stock.adjusted
 */

export async function getInventoryAudit(
  filters: InventoryHistoryFilters,
  signal?: AbortSignal,
): Promise<InventoryAuditResponse> {
  const response =
    await browserApi<unknown>(
      buildInventoryAuditApiUrl(filters),
      {
        method: "GET",
        signal,
      },
    );

  return validateResponse(
    response,
    inventoryAuditResponseSchema,
  );
}