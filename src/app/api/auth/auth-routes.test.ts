// @vitest-environment node

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock(
  "@/features/auth/server/owner-auth-service",
  () => ({
    loginOwner: vi.fn(),
    getOwnerMe: vi.fn(),
    logoutOwner: vi.fn(),
    requestOwnerOtp: vi.fn(),
    setOwnerPassword: vi.fn(),
  }),
);

import { cookies } from "next/headers";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  getOwnerMe,
  loginOwner,
  logoutOwner,
  requestOwnerOtp,
  setOwnerPassword,
} from "@/features/auth/server/owner-auth-service";

import { getAdminCookieName } from "@/server/session/admin-session";

import { POST as loginRoute } from "./login/route";
import { GET as meRoute } from "./me/route";
import { POST as logoutRoute } from "./logout/route";
import { POST as otpRoute } from "./otp/route";
import { POST as passwordRoute } from "./password/route";

const APP_ORIGIN = "http://localhost:3001";

const TOKEN = "a".repeat(43);

const PASSWORD = "Example-password-2026!";

const CHALLENGE_ID =
  "3fa85f64-5717-4562-b3fc-2c963f66afa6";

function createPostRequest(
  path: string,
  body?: unknown,
): Request {
  const headers = new Headers({
    Origin: APP_ORIGIN,
    "X-Requested-With": "XMLHttpRequest",
    "Sec-Fetch-Site": "same-origin",
  });

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  return new Request(`${APP_ORIGIN}${path}`, {
    method: "POST",
    headers,
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
  });
}

function mockSessionCookie(token: string | null): void {
  vi.mocked(cookies).mockResolvedValue({
    get: (name: string) =>
      token && name === getAdminCookieName()
        ? { name, value: token }
        : undefined,
  } as unknown as Awaited<ReturnType<typeof cookies>>);
}

beforeEach(() => {
  vi.resetAllMocks();

  vi.stubEnv("ADMIN_APP_ORIGIN", APP_ORIGIN);

  mockSessionCookie(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("authentication BFF", () => {
  it("sets an HttpOnly cookie without exposing the token in login JSON", async () => {
    vi.mocked(loginOwner).mockResolvedValue({
      access_token: TOKEN,
      token_type: "Bearer",
      expires_in: 43_200,
    });

    vi.mocked(getOwnerMe).mockResolvedValue({
      role: "shared-admin",
    });

    const response = await loginRoute(
      createPostRequest("/api/auth/login", {
        phone: "09123456789",
        password: PASSWORD,
      }),
    );

    expect(response.status).toBe(200);

    expect(loginOwner).toHaveBeenCalledWith({
      phone: "09123456789",
      password: PASSWORD,
    });

    expect(getOwnerMe).toHaveBeenCalledWith(TOKEN);

    const body = await response.json();

    expect(body).toEqual({
      authenticated: true,
      role: "shared-admin",
    });

    expect(JSON.stringify(body)).not.toContain(TOKEN);

    const setCookie =
      response.headers.get("set-cookie") ?? "";

    expect(setCookie).toContain(
      `${getAdminCookieName()}=${TOKEN}`,
    );

    expect(setCookie).toContain("HttpOnly");
  expect(setCookie).toMatch(/(?:^|;\s*)SameSite=Strict(?:;|$)/i); 
    expect(response.headers.get("cache-control")).toContain(
      "no-store",
    );
  });

  it("does not create a session when backend credentials are rejected", async () => {
    vi.mocked(loginOwner).mockRejectedValue(
      new ApiError({
        status: 401,
        code: "INVALID_CREDENTIALS",
        message: "Invalid credentials",
      }),
    );

    const response = await loginRoute(
      createPostRequest("/api/auth/login", {
        phone: "09123456789",
        password: PASSWORD,
      }),
    );

    expect(response.status).toBe(401);

    expect(getOwnerMe).not.toHaveBeenCalled();

    expect(
      response.headers.get("set-cookie"),
    ).toBeNull();
  });

  it("does not create a session if backend session validation fails", async () => {
    vi.mocked(loginOwner).mockResolvedValue({
      access_token: TOKEN,
      token_type: "Bearer",
      expires_in: 43_200,
    });

    vi.mocked(getOwnerMe).mockRejectedValue(
      new ApiError({
        status: 401,
        code: "UNAUTHORIZED",
        message: "Session invalid",
      }),
    );

    vi.mocked(logoutOwner).mockResolvedValue({
      logged_out: true,
    });

    const response = await loginRoute(
      createPostRequest("/api/auth/login", {
        phone: "09123456789",
        password: PASSWORD,
      }),
    );

    expect(response.status).toBe(401);

    expect(logoutOwner).toHaveBeenCalledWith(TOKEN);

    expect(
      response.headers.get("set-cookie"),
    ).toBeNull();
  });

  it("blocks cross-origin login requests before calling the backend", async () => {
    const request = createPostRequest(
      "/api/auth/login",
      {
        phone: "09123456789",
        password: PASSWORD,
      },
    );

    request.headers.set(
      "Origin",
      "https://attacker.example",
    );

    const response = await loginRoute(request);

    expect(response.status).toBe(403);

    expect(loginOwner).not.toHaveBeenCalled();
  });

  it("rejects oversized JSON before forwarding credentials", async () => {
    const response = await loginRoute(
      createPostRequest("/api/auth/login", {
        phone: "09123456789",
        password: "x".repeat(10_000),
      }),
    );

    expect(response.status).toBe(413);

    expect(loginOwner).not.toHaveBeenCalled();
  });

  it("rejects /me without an administrator session", async () => {
    mockSessionCookie(null);

    const response = await meRoute();

    expect(response.status).toBe(401);

    expect(getOwnerMe).not.toHaveBeenCalled();

    expect(response.headers.get("set-cookie")).toContain(
      "Max-Age=0",
    );
  });

  it("returns the authenticated role for a valid session", async () => {
    mockSessionCookie(TOKEN);

    vi.mocked(getOwnerMe).mockResolvedValue({
      role: "shared-admin",
    });

    const response = await meRoute();

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      authenticated: true,
      role: "shared-admin",
    });

    expect(getOwnerMe).toHaveBeenCalledWith(TOKEN);
  });

  it("clears the session after a confirmed protected-API 401", async () => {
    mockSessionCookie(TOKEN);

    vi.mocked(getOwnerMe).mockRejectedValue(
      new ApiError({
        status: 401,
        code: "UNAUTHORIZED",
        message: "Session revoked",
      }),
    );

    const response = await meRoute();

    expect(response.status).toBe(401);

    expect(response.headers.get("set-cookie")).toContain(
      "Max-Age=0",
    );
  });

  it("preserves the cookie when backend session validation is temporarily unavailable", async () => {
    mockSessionCookie(TOKEN);

    vi.mocked(getOwnerMe).mockRejectedValue(
      new ApiError({
        status: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Backend unavailable",
      }),
    );

    const response = await meRoute();

    expect(response.status).toBe(503);

    expect(
      response.headers.get("set-cookie"),
    ).toBeNull();
  });

  it("preserves the cookie when /me is rate-limited", async () => {
    mockSessionCookie(TOKEN);

    vi.mocked(getOwnerMe).mockRejectedValue(
      new ApiError({
        status: 429,
        code: "RATE_LIMIT",
        message: "Try again later",
      }),
    );

    const response = await meRoute();

    expect(response.status).toBe(429);

    expect(
      response.headers.get("set-cookie"),
    ).toBeNull();
  });

  it("revokes the current session and removes its cookie on logout", async () => {
    mockSessionCookie(TOKEN);

    vi.mocked(logoutOwner).mockResolvedValue({
      logged_out: true,
    });

    const response = await logoutRoute(
      createPostRequest("/api/auth/logout"),
    );

    expect(response.status).toBe(200);

    expect(logoutOwner).toHaveBeenCalledWith(TOKEN);

    expect(await response.json()).toEqual({
      logged_out: true,
      server_revocation_confirmed: true,
    });

    expect(response.headers.get("set-cookie")).toContain(
      "Max-Age=0",
    );
  });

  it("reports uncertain server revocation without keeping the local cookie", async () => {
    mockSessionCookie(TOKEN);

    vi.mocked(logoutOwner).mockRejectedValue(
      new ApiError({
        status: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Backend unavailable",
      }),
    );

    const response = await logoutRoute(
      createPostRequest("/api/auth/logout"),
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      logged_out: true,
      server_revocation_confirmed: false,
    });

    expect(response.headers.get("set-cookie")).toContain(
      "Max-Age=0",
    );
  });

  it("never calls the OTP endpoint without a valid request origin", async () => {
    const request = createPostRequest(
      "/api/auth/otp",
      {
        purpose: "owner-password",
      },
    );

    request.headers.delete("Origin");

    const response = await otpRoute(request);

    expect(response.status).toBe(403);

    expect(requestOwnerOtp).not.toHaveBeenCalled();
  });

  it("forwards only the supported OTP request fields", async () => {
    vi.mocked(requestOwnerOtp).mockResolvedValue({
      challenge_id: CHALLENGE_ID,
      expires_in: 300,
      resend_after: 60,
    });

    const response = await otpRoute(
      createPostRequest("/api/auth/otp", {
        purpose: "owner-password",
      }),
    );

    expect(response.status).toBe(200);

    expect(requestOwnerOtp).toHaveBeenCalledWith({
      purpose: "owner-password",
    });
  });

  it("clears the local session after a successful password change", async () => {
    vi.mocked(setOwnerPassword).mockResolvedValue({
      changed: true,
      login_required: true,
    });

    const response = await passwordRoute(
      createPostRequest("/api/auth/password", {
        purpose: "owner-password",
        challenge_id: CHALLENGE_ID,
        code: "123456",
        password: PASSWORD,
      }),
    );

    expect(response.status).toBe(200);

    expect(setOwnerPassword).toHaveBeenCalledWith({
      purpose: "owner-password",
      challenge_id: CHALLENGE_ID,
      code: "123456",
      password: PASSWORD,
    });

    expect(await response.json()).toEqual({
      changed: true,
      login_required: true,
    });

    expect(response.headers.get("set-cookie")).toContain(
      "Max-Age=0",
    );
  });
});