import "server-only";

import type { NextResponse } from "next/server";

import { jsonNoStore, routeErrorResponse } from "@/server/api/route-error";

import { readJsonBody } from "@/server/api/read-json-body";

import { assertSameOrigin } from "@/server/security/assert-same-origin";

import { readAdminSessionToken } from "@/server/session/admin-session";

import {
  publicationPreview,
  publicationValidate,
  publicationMutate,
  publicationDelete,
} from "./publication-service";

import { publicationValidateBody, type PublicationAction } from "./publication-schema";

export type PublicationContext = {
  params: Promise<{ id: string }>;
};

function privatePreview(response: NextResponse): NextResponse {
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");

  return response;
}

export async function publicationPreviewHandler(_request: Request, context: PublicationContext) {
  try {
    const token = await readAdminSessionToken();

    if (!token) {
      return privatePreview(jsonNoStore({ code: "UNAUTHORIZED" }, 401));
    }

    const { id } = await context.params;

    return privatePreview(jsonNoStore(await publicationPreview(token, id)));
  } catch (error) {
    return privatePreview(routeErrorResponse(error));
  }
}

export async function publicationActionHandler(
  request: Request,
  context: PublicationContext,
  action: PublicationAction | "validate" | "delete",
) {
  try {
    assertSameOrigin(request);

    const token = await readAdminSessionToken();

    if (!token) {
      return jsonNoStore({ code: "UNAUTHORIZED" }, 401);
    }

    const body = await readJsonBody(request);

    const { id } = await context.params;

    if (action === "validate") {
      publicationValidateBody.parse(body);

      return jsonNoStore(await publicationValidate(token, id));
    }

    if (action === "delete") {
      return jsonNoStore(await publicationDelete(token, id, body));
    }

    return jsonNoStore(await publicationMutate(token, id, action, body));
  } catch (error) {
    return routeErrorResponse(error);
  }
}
