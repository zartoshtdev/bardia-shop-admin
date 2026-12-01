import {
  adminJson,
  adminRouteError,
  assertAdminMutationRequest,
  readValidatedAdminBody,
  requireAdminToken,
  validateAdminResourceId,
} from "@/server/api/admin-resource-route";

import {
  readProductJsonBody,
} from "@/server/api/product-json-body";

import {
  getProductFromBackend,
  updateProductOnBackend,
  deleteProductOnBackend,
} from "@/features/products/server/products-service";

import {
  productUpdateInputSchema,
  productDeleteInputSchema,
} from "@/features/products/schemas/product-write-schema";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: Context,
) {
  try {
    const token = await requireAdminToken();

    const { id } = await context.params;

    const productId =
      validateAdminResourceId(id);

    const product =
      await getProductFromBackend(
        token,
        productId,
      );

    return adminJson(product);
  } catch (error) {
    return adminRouteError(error);
  }
}

export async function PUT(
  request: Request,
  context: Context,
) {
  try {
    assertAdminMutationRequest(request);

    const token = await requireAdminToken();

    const { id } = await context.params;

    const productId =
      validateAdminResourceId(id);

    const body =
      await readProductJsonBody(request);

    const input =
      productUpdateInputSchema.parse(body);

    const product =
      await updateProductOnBackend(
        token,
        productId,
        input,
      );

    return adminJson(product);
  } catch (error) {
    return adminRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: Context,
) {
  try {
    assertAdminMutationRequest(request);

    const token = await requireAdminToken();

    const { id } = await context.params;

    const productId =
      validateAdminResourceId(id);

    const input =
      await readValidatedAdminBody(
        request,
        productDeleteInputSchema,
      );

    const result =
      await deleteProductOnBackend(
        token,
        productId,
        input.reason,
      );

    return adminJson(result);
  } catch (error) {
    return adminRouteError(error);
  }
}