import { NextResponse } from "next/server";

import { ApiError } from "@/shared/lib/api/api-error";

import { logoutOwner } from "@/features/auth/server/owner-auth-service";

import {
  jsonNoStore,
  routeErrorResponse,
} from "@/server/api/route-error";

import {
  clearAdminSessionCookie,
  readAdminSessionToken,
} from "@/server/session/admin-session";

import { assertSameOrigin } from "@/server/security/assert-same-origin";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
  } catch (error) {
    return routeErrorResponse(error);
  }

  const token = await readAdminSessionToken();

  let serverRevocationConfirmed: boolean | null = null;

  if (token) {
    try {
      await logoutOwner(token);
      serverRevocationConfirmed = true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        // Token is already invalid or revoked.
        serverRevocationConfirmed = true;
      } else {
        // Network/server outcome is uncertain.
        serverRevocationConfirmed = false;
      }
    }
  }

  const response = jsonNoStore({
    logged_out: true,
    server_revocation_confirmed: serverRevocationConfirmed,
  });

  // Local logout happens even if backend revocation was unconfirmed.
  clearAdminSessionCookie(response);

  return response;
}