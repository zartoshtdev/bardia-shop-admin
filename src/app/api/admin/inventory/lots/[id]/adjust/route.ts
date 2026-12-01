import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import {
  backendRequest,
} from "@/server/api/backend-client";

import {
  adjustInventoryLotInputSchema,
} from "@/features/inventory/schemas/inventory-schema";

/*
 * ==================================================
 * 01. ROUTE CONFIGURATION
 * ==================================================
 */

export const dynamic = "force-dynamic";

/*
 * ==================================================
 * 02. ROUTE CONTEXT
 * ==================================================
 */

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

/*
 * ==================================================
 * 03. ADJUST PHYSICAL INVENTORY
 * ==================================================
 *
 * POST /api/admin/inventory/lots/{id}/adjust
 *
 * Request:
 *
 * {
 *   operation_id: UUID,
 *   delta: integer,
 *   reason: string
 * }
 *
 * IMPORTANT:
 *
 * A retry MUST preserve the same:
 *
 * - lot ID
 * - operation ID
 * - delta
 * - reason
 */

export async function POST(
  request: Request,
  context: RouteContext,
) {
  try {
    /*
     * ----------------------------------------------
     * 03.1. SECURITY
     * ----------------------------------------------
     */

    assertAdminMutationRequest(request);

    const token =
      await requireAdminToken();

    /*
     * ----------------------------------------------
     * 03.2. VALIDATE LOT ID
     * ----------------------------------------------
     */

    const { id } =
      await context.params;

    const lotId =
      validateAdminResourceId(id);

    /*
     * ----------------------------------------------
     * 03.3. VALIDATE ADJUSTMENT BODY
     * ----------------------------------------------
     */

    const input =
      await readValidatedAdminBody(
        request,
        adjustInventoryLotInputSchema,
      );

    /*
     * ----------------------------------------------
     * 03.4. EXECUTE ON REAL BACKEND
     * ----------------------------------------------
     *
     * No local stock calculation.
     *
     * Backend transactions enforce stock
     * allocation and concurrency rules.
     */

    const response =
      await backendRequest<unknown>(
        `/api/admin/inventory/lots/${lotId}/adjust`,
        {
          method: "POST",
          bearerToken: token,
          json: input,
        },
      );

    /*
     * ----------------------------------------------
     * 03.5. RETURN MOVEMENT AND REPLAY STATUS
     * ----------------------------------------------
     */

    return adminJson(response);
  } catch (error) {
    return adminRouteError(error);
  }
}