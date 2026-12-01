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
  updateInventoryLotInputSchema,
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
 * 03. UPDATE INVENTORY LOT DETAILS
 * ==================================================
 *
 * PUT /api/admin/inventory/lots/{id}
 *
 * Editable:
 * - batch_code
 * - expires_on
 * - sellable
 * - reason
 *
 * Physical stock is NOT changed here.
 */

export async function PUT(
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
     * 03.3. VALIDATE REQUEST BODY
     * ----------------------------------------------
     */

    const input =
      await readValidatedAdminBody(
        request,
        updateInventoryLotInputSchema,
      );

    /*
     * ----------------------------------------------
     * 03.4. FORWARD TO BACKEND
     * ----------------------------------------------
     */

    const response =
      await backendRequest<unknown>(
        `/api/admin/inventory/lots/${lotId}`,
        {
          method: "PUT",
          bearerToken: token,
          json: input,
        },
      );

    /*
     * ----------------------------------------------
     * 03.5. RETURN UPDATED LOT
     * ----------------------------------------------
     */

    return adminJson(response);
  } catch (error) {
    return adminRouteError(error);
  }
}