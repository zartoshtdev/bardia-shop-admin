import { NextResponse } from "next/server";

import { ownerLoginSchema } from "@/features/auth/schemas/owner-auth-schema";

import {
  getOwnerMe,
  loginOwner,
  logoutOwner,
} from "@/features/auth/server/owner-auth-service";

import { readJsonBody } from "@/server/api/read-json-body";

import {
  jsonNoStore,
  routeErrorResponse,
} from "@/server/api/route-error";

import { setAdminSessionCookie } from "@/server/session/admin-session";
import { assertSameOrigin } from "@/server/security/assert-same-origin";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);

    const body = await readJsonBody(request);
    const credentials = ownerLoginSchema.parse(body);

    const loginResult = await loginOwner(credentials);

    let owner;

    try {
      owner = await getOwnerMe(loginResult.access_token);
    } catch (error) {
      // Best-effort revocation if the new session cannot be validated.
      try {
        await logoutOwner(loginResult.access_token);
      } catch {
        // Do not expose the token or hide the original error.
      }

      throw error;
    }

    const response = jsonNoStore({
      authenticated: true,
      role: owner.role,
    });

    setAdminSessionCookie(
      response,
      loginResult.access_token,
      loginResult.expires_in,
    );

    return response;
  } catch (error) {
    return routeErrorResponse(error);
  }
}