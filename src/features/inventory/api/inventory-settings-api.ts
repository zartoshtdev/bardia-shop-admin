import {
  ApiError,
} from "@/shared/lib/api/api-error";

import {
  browserApi,
} from "@/shared/lib/api/browser-client";

import {
  inventorySettingsSchema,
  updateInventorySettingsSchema,
  type InventorySettings,
  type UpdateInventorySettingsInput,
} from "../schemas/inventory-settings-schema";

/*
 * ==================================================
 * 01. VALIDATE SERVER RESPONSE
 * ==================================================
 */

function validateSettingsResponse(
  response: unknown,
): InventorySettings {
  const parsed =
    inventorySettingsSchema.safeParse(
      response,
    );

  if (!parsed.success) {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message:
        "ساختار پاسخ تنظیمات فروشگاه معتبر نیست.",
    });
  }

  return parsed.data;
}

/*
 * ==================================================
 * 02. GET REAL SETTINGS
 * ==================================================
 */

export async function getInventorySettings(
  signal?: AbortSignal,
): Promise<InventorySettings> {
  const response =
    await browserApi<unknown>(
      "/api/admin/settings",
      {
        method: "GET",
        signal,
      },
    );

  return validateSettingsResponse(
    response,
  );
}

/*
 * ==================================================
 * 03. UPDATE COMPLETE SETTINGS
 * ==================================================
 *
 * The API does not support a partial PATCH.
 *
 * Never construct a request containing only
 * expiry_warning_days or reservation_minutes.
 */

export async function updateInventorySettings(
  input: UpdateInventorySettingsInput,
): Promise<InventorySettings> {
  const payload =
    updateInventorySettingsSchema.parse(
      input,
    );

  const response =
    await browserApi<unknown>(
      "/api/admin/settings",
      {
        method: "PUT",
        json: payload,
      },
    );

  return validateSettingsResponse(
    response,
  );
}