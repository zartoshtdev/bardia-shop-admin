import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import {
  deleteCategoryOnBackend,
  updateCategoryOnBackend,
} from "@/features/categories/server/category-service";

import {
  categoryDeleteInputSchema,
  categoryInputSchema,
} from "@/features/categories/schemas/category-schema";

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
      categoryInputSchema,
    );

    const category = await updateCategoryOnBackend(
      bearerToken,
      id,
      input,
    );

    return adminJson(category);
  } catch (error) {
    return adminRouteError(error);
  }
}

export async function DELETE(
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
      categoryDeleteInputSchema,
    );

    const result = await deleteCategoryOnBackend(
      bearerToken,
      id,
      input.reason,
    );

    return adminJson(result);
  } catch (error) {
    return adminRouteError(error);
  }
}