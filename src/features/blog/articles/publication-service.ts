import "server-only";

import { ApiError } from "@/shared/lib/api/api-error";
import { backendRequest } from "@/server/api/backend-client";

import {
  publicationIdSchema,
  publicationPreviewSchema,
  publicationValidationSchema,
  publicationStateSchema,
  publicationPublishBody,
  publicationScheduleBody,
  publicationVersionBody,
  publicationDeleteBody,
  publicationDeleteResultSchema,
  type PublicationAction,
} from "./publication-schema";

function articlePath(id: string): string {
  return `/api/admin/articles/${publicationIdSchema.parse(id)}`;
}

function verified<T>(
  schema: {
    safeParse(raw: unknown): { success: true; data: T } | { success: false };
  },
  raw: unknown,
): T {
  const result = schema.safeParse(raw);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "Invalid backend publication response.",
    });
  }

  return result.data;
}

export async function publicationPreview(token: string, id: string) {
  const raw = await backendRequest<unknown>(`${articlePath(id)}/preview`, { bearerToken: token });

  return verified(publicationPreviewSchema, raw);
}

export async function publicationValidate(token: string, id: string) {
  const raw = await backendRequest<unknown>(`${articlePath(id)}/validate`, {
    bearerToken: token,
    method: "POST",
    json: {},
  });

  return verified(publicationValidationSchema, raw);
}

export async function publicationMutate(
  token: string,
  id: string,
  action: PublicationAction,
  input: unknown,
) {
  const body =
    action === "publish"
      ? publicationPublishBody.parse(input)
      : action === "schedule"
        ? publicationScheduleBody.parse(input)
        : publicationVersionBody.parse(input);

  const suffix = action === "cancel" ? "schedule/cancel" : action;

  const raw = await backendRequest<unknown>(`${articlePath(id)}/${suffix}`, {
    bearerToken: token,
    method: "POST",
    json: body,
  });

  return verified(publicationStateSchema, raw);
}

export async function publicationDelete(token: string, id: string, input: unknown) {
  const body = publicationDeleteBody.parse(input);

  const raw = await backendRequest<unknown>(articlePath(id), {
    bearerToken: token,
    method: "DELETE",
    json: body,
  });

  return verified(publicationDeleteResultSchema, raw);
}
