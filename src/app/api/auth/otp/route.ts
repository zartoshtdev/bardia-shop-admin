import { NextResponse } from "next/server";

import { ownerOtpRequestSchema } from "@/features/auth/schemas/owner-auth-schema";

import { requestOwnerOtp } from "@/features/auth/server/owner-auth-service";

import { readJsonBody } from "@/server/api/read-json-body";

import {
  jsonNoStore,
  routeErrorResponse,
} from "@/server/api/route-error";

import { assertSameOrigin } from "@/server/security/assert-same-origin";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);

    const body = await readJsonBody(request);
    const input = ownerOtpRequestSchema.parse(body);

    const result = await requestOwnerOtp(input);

    return jsonNoStore(result);
  } catch (error) {
    return routeErrorResponse(error);
  }
}