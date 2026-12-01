import { NextResponse } from "next/server";

import { ownerSetPasswordSchema } from "@/features/auth/schemas/owner-auth-schema";

import { setOwnerPassword } from "@/features/auth/server/owner-auth-service";

import { readJsonBody } from "@/server/api/read-json-body";

import {
  jsonNoStore,
  routeErrorResponse,
} from "@/server/api/route-error";

import { clearAdminSessionCookie } from "@/server/session/admin-session";
import { assertSameOrigin } from "@/server/security/assert-same-origin";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);

    const body = await readJsonBody(request);
    const input = ownerSetPasswordSchema.parse(body);

    const result = await setOwnerPassword(input);

    const response = jsonNoStore(result);

    // Password changes revoke all owner sessions on the backend.
    clearAdminSessionCookie(response);

    return response;
  } catch (error) {
    return routeErrorResponse(error);
  }
}