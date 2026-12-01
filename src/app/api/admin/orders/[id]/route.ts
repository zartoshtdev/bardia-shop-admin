import { z } from "zod";

import {
  adminJson,
  adminRouteError,
  requireAdminToken,
} from "@/server/api/admin-resource-route";

import { backendRequest } from "@/server/api/backend-client";
import { getBackendOrigin } from "@/server/config/backend-env";
import { ApiError } from "@/shared/lib/api/api-error";

import {
  orderDetailSchema,
} from "@/features/orders/schemas/orders-schema";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  try {
    const { id } = await context.params;

    if (!z.uuid().safeParse(id).success) {
      return adminJson(
        {
          code: "VALIDATION_ERROR",
          message: "شناسه سفارش معتبر نیست.",
          field: "id",
        },
        400,
      );
    }

    const token = await requireAdminToken();

    const response = await backendRequest<unknown>(
      `/api/admin/orders/${id}`,
      { bearerToken: token },
    );

    const parsed = orderDetailSchema.safeParse(response);

    if (!parsed.success) {
      throw new ApiError({
        status: 502,
        code: "INVALID_BACKEND_RESPONSE",
        message: "ساختار جزئیات سفارش معتبر نیست.",
      });
    }

    const origin = getBackendOrigin();

    const fallbackImage = new URL(
      "/api/media/placeholder.svg",
      origin,
    ).toString();

    const detail = {
      ...parsed.data,
      items: parsed.data.items.map((item) => ({
        ...item,
        image_urls: (
          item.image_urls.length
            ? item.image_urls
            : ["/api/media/placeholder.svg"]
        ).map((path) =>
          path.startsWith("/api/media/")
            ? new URL(path, origin).toString()
            : fallbackImage,
        ),
      })),
    };

    return adminJson(detail);
  } catch (error) {
    return adminRouteError(error);
  }
}