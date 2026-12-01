import "server-only";

import { z } from "zod";

import { backendRequest } from "@/server/api/backend-client";
import { readAdminSessionToken } from "@/server/session/admin-session";
import { ApiError } from "@/shared/lib/api/api-error";

import {
  ownerLoginResponseSchema,
  ownerLogoutResponseSchema,
  ownerMeResponseSchema,
  ownerOtpResponseSchema,
  ownerPasswordResponseSchema,
} from "../schemas/owner-auth-schema";

import type {
  OwnerLoginPayload,
  OwnerOtpRequest,
  OwnerSetPasswordPayload,
} from "../types/owner-auth";

const AUTH_BASE = "/api/auth/owner";

function validateBackendResponse<S extends z.ZodType>(
  schema: S,
  data: unknown,
): z.output<S> {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw new ApiError({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
      message: "Backend returned an invalid response.",
    });
  }

  return result.data;
}

export async function loginOwner(input: OwnerLoginPayload) {
  const data = await backendRequest<unknown>(`${AUTH_BASE}/login`, {
    method: "POST",
    json: input,
  });

  return validateBackendResponse(ownerLoginResponseSchema, data);
}

export async function getOwnerMe(accessToken: string) {
  const data = await backendRequest<unknown>(`${AUTH_BASE}/me`, {
    method: "GET",
    bearerToken: accessToken,
  });

  return validateBackendResponse(ownerMeResponseSchema, data);
}

export async function logoutOwner(accessToken: string) {
  const data = await backendRequest<unknown>(`${AUTH_BASE}/logout`, {
    method: "POST",
    bearerToken: accessToken,
  });

  return validateBackendResponse(ownerLogoutResponseSchema, data);
}

export async function requestOwnerOtp(input: OwnerOtpRequest) {
  const data = await backendRequest<unknown>(`${AUTH_BASE}/otp`, {
    method: "POST",
    json: input,
  });

  return validateBackendResponse(ownerOtpResponseSchema, data);
}

export async function setOwnerPassword(
  input: OwnerSetPasswordPayload,
) {
  const data = await backendRequest<unknown>(`${AUTH_BASE}/password`, {
    method: "POST",
    json: input,
  });

  return validateBackendResponse(ownerPasswordResponseSchema, data);
}

/**
 * Result of checking access to the administrator application.
 *
 * A temporary backend failure must not be mistaken
 * for an invalid or expired session.
 */
export type OwnerAccessStatus =
  | "authenticated"
  | "unauthenticated"
  | "unavailable";

export async function resolveOwnerAccess(): Promise<OwnerAccessStatus> {
  const token = await readAdminSessionToken();

  if (!token) {
    return "unauthenticated";
  }

  try {
    await getOwnerMe(token);
    return "authenticated";
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return "unauthenticated";
    }

    return "unavailable";
  }
}