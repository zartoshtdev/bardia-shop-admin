import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import {
  backendRequest,
} from "@/server/api/backend-client";

import {
  updateInventorySettingsSchema,
} from "@/features/inventory/schemas/inventory-settings-schema";

/*
 * ==================================================
 * 01. ROUTE CONFIGURATION
 * ==================================================
 */

export const dynamic = "force-dynamic";

/*
 * ==================================================
 * 02. GET SETTINGS
 * ==================================================
 *
 * GET /api/admin/settings
 *
 * Uses the existing administrator session.
 * No response caching.
 */

export async function GET() {
  try {
    const token =
      await requireAdminToken();

    const response =
      await backendRequest<unknown>(
        "/api/admin/settings",
        {
          method: "GET",
          bearerToken: token,
        },
      );

    return adminJson(response);
  } catch (error) {
    return adminRouteError(error);
  }
}

/*
 * ==================================================
 * 03. UPDATE SETTINGS
 * ==================================================
 *
 * PUT /api/admin/settings
 *
 * All fields are required:
 *
 * - store_name
 * - store_phone
 * - expiry_warning_days
 * - reservation_minutes
 *
 * The frontend must preserve the current
 * store contact fields.
 */

export async function PUT(
  request: Request,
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
     * 03.2. VALIDATE COMPLETE BODY
     * ----------------------------------------------
     */

    const input =
      await readValidatedAdminBody(
        request,
        updateInventorySettingsSchema,
      );

    /*
     * ----------------------------------------------
     * 03.3. FORWARD TO NESTJS
     * ----------------------------------------------
     */

    const response =
      await backendRequest<unknown>(
        "/api/admin/settings",
        {
          method: "PUT",
          bearerToken: token,
          json: input,
        },
      );

    return adminJson(response);
  } catch (error) {
    return adminRouteError(error);
  }
}