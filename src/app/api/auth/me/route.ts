import { NextResponse } from "next/server";

import { ApiError } from "@/shared/lib/api/api-error";

import { getOwnerMe } from "@/features/auth/server/owner-auth-service";

import {
  jsonNoStore,
  routeErrorResponse,
} from "@/server/api/route-error";

import {
  clearAdminSessionCookie,
  readAdminSessionToken,
} from "@/server/session/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const token = await readAdminSessionToken();

  if (!token) {
    const response = jsonNoStore(
      {
        code: "UNAUTHORIZED",
        message: "Authentication required.",
      },
      401,
    );

    clearAdminSessionCookie(response);
    return response;
  }

  try {
    const owner = await getOwnerMe(token);

    return jsonNoStore({
      authenticated: true,
      role: owner.role,
    });
  } catch (error) {
    const response = routeErrorResponse(error);

    // Only a confirmed protected-API 401 invalidates this session.
    if (error instanceof ApiError && error.status === 401) {
      clearAdminSessionCookie(response);
    }

    return response;
  }
}