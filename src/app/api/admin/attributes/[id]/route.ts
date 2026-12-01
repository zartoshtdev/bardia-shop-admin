import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import { updateAttributeOnBackend } from "@/features/attributes/server/attribute-service";

import { attributeInputSchema } from "@/features/attributes/schemas/attribute-schema";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(
  request: Request,
  context: RouteContext,
) {
  try {
    assertAdminMutationRequest(request);

    const bearerToken = await requireAdminToken();

    const { id: rawId } = await context.params;

    const id = validateAdminResourceId(rawId);

    const input = await readValidatedAdminBody(
      request,
      attributeInputSchema,
    );

    const attribute = await updateAttributeOnBackend(
      bearerToken,
      id,
      input,
    );

    return adminJson(attribute);
  } catch (error) {
    return adminRouteError(error);
  }
}