import "server-only";

import { randomUUID } from "node:crypto";

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

const MAX_SESSION_SECONDS = 43_200;

const WORKSPACE_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function workspaceCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-admin_workspace" : "admin_workspace_dev";
}

export async function readAdminWorkspaceId(): Promise<string | null> {
  const store = await cookies();
  const id = store.get(workspaceCookieName())?.value;

  return id && WORKSPACE_ID_PATTERN.test(id) ? id : null;
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function getAdminCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-admin_session" : "admin_session_dev";
}

function getCookieSecurityOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
  };
}

export async function readAdminSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();

  const token = cookieStore.get(getAdminCookieName())?.value;

  if (!token || !TOKEN_PATTERN.test(token)) {
    return null;
  }

  return token;
}

export function setAdminSessionCookie(
  response: NextResponse,
  token: string,
  expiresInSeconds: number,
): void {
  if (!TOKEN_PATTERN.test(token)) {
    throw new TypeError("Invalid administrator token format.");
  }

  if (!Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
    throw new RangeError("Invalid session lifetime.");
  }

  const maxAge = Math.min(MAX_SESSION_SECONDS, Math.floor(expiresInSeconds));

  response.cookies.set(getAdminCookieName(), token, {
    ...getCookieSecurityOptions(),
    maxAge,
  });

  // This is an opaque workspace identifier, NOT an auth token.
  // A new successful login always receives a new identifier.
  response.cookies.set(workspaceCookieName(), randomUUID(), {
    ...getCookieSecurityOptions(),
    maxAge,
  });
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(getAdminCookieName(), "", {
    ...getCookieSecurityOptions(),
    maxAge: 0,
  });

  response.cookies.set(workspaceCookieName(), "", {
    ...getCookieSecurityOptions(),
    maxAge: 0,
  });
}
