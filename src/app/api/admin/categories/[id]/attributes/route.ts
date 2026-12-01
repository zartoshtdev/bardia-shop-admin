import {
  adminJson,
  adminRouteError,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import { listEffectiveAttributesFromBackend } from "@/features/attributes/server/attribute-service";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  try {
    const bearerToken = await requireAdminToken();

    const { id: rawId } = await context.params;

    const id = validateAdminResourceId(rawId);

    const attributes =
      await listEffectiveAttributesFromBackend(
        bearerToken,
        id,
      );

    return adminJson(attributes);
  } catch (error) {
    return adminRouteError(error);
  }
}