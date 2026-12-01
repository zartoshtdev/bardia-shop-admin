// @vitest-environment node

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/server/api/backend-client", () => ({
  backendRequest: vi.fn(),
}));

vi.mock("@/server/session/admin-session", () => ({
  readAdminSessionToken: vi.fn(),
}));

import { backendRequest } from "@/server/api/backend-client";

import { readAdminSessionToken } from "@/server/session/admin-session";

import { ApiError } from "@/shared/lib/api/api-error";

import {
  getOwnerMe,
  loginOwner,
  logoutOwner,
  requestOwnerOtp,
  resolveOwnerAccess,
  setOwnerPassword,
} from "./owner-auth-service";

const TOKEN = "a".repeat(43);

const PASSWORD = "Example-password-2026!";

const CHALLENGE_ID =
  "3fa85f64-5717-4562-b3fc-2c963f66afa6";

const mockedBackend = vi.mocked(backendRequest);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("owner authentication backend contract", () => {
  it("uses the exact owner login endpoint", async () => {
    mockedBackend.mockResolvedValueOnce({
      access_token: TOKEN,
      token_type: "Bearer",
      expires_in: 43_200,
    });

    const credentials = {
      phone: "09123456789",
      password: PASSWORD,
    };

    const result = await loginOwner(credentials);

    expect(mockedBackend).toHaveBeenCalledWith(
      "/api/auth/owner/login",
      {
        method: "POST",
        json: credentials,
      },
    );

    expect(result.access_token).toBe(TOKEN);
  });

  it("sends the token as Bearer credentials for /me", async () => {
    mockedBackend.mockResolvedValueOnce({
      role: "shared-admin",
    });

    const result = await getOwnerMe(TOKEN);

    expect(mockedBackend).toHaveBeenCalledWith(
      "/api/auth/owner/me",
      {
        method: "GET",
        bearerToken: TOKEN,
      },
    );

    expect(result).toEqual({
      role: "shared-admin",
    });
  });

  it("uses the exact logout endpoint and current token", async () => {
    mockedBackend.mockResolvedValueOnce({
      logged_out: true,
    });

    await logoutOwner(TOKEN);

    expect(mockedBackend).toHaveBeenCalledWith(
      "/api/auth/owner/logout",
      {
        method: "POST",
        bearerToken: TOKEN,
      },
    );
  });

  it("requests an OTP without a phone number", async () => {
    mockedBackend.mockResolvedValueOnce({
      challenge_id: CHALLENGE_ID,
      expires_in: 300,
      resend_after: 60,
    });

    await requestOwnerOtp({
      purpose: "owner-password",
    });

    expect(mockedBackend).toHaveBeenCalledWith(
      "/api/auth/owner/otp",
      {
        method: "POST",
        json: {
          purpose: "owner-password",
        },
      },
    );
  });

  it("uses the combined OTP verification and password endpoint", async () => {
    mockedBackend.mockResolvedValueOnce({
      changed: true,
      login_required: true,
    });

    const payload = {
      purpose: "owner-password" as const,
      challenge_id: CHALLENGE_ID,
      code: "123456",
      password: PASSWORD,
    };

    await setOwnerPassword(payload);

    expect(mockedBackend).toHaveBeenCalledWith(
      "/api/auth/owner/password",
      {
        method: "POST",
        json: payload,
      },
    );
  });

  it("rejects malformed backend login responses", async () => {
    mockedBackend.mockResolvedValueOnce({
      access_token: "invalid-token",
      token_type: "Bearer",
      expires_in: 43_200,
    });

    await expect(
      loginOwner({
        phone: "09123456789",
        password: PASSWORD,
      }),
    ).rejects.toMatchObject({
      status: 502,
      code: "INVALID_BACKEND_RESPONSE",
    });
  });

  it("does not contact the backend if no session cookie exists", async () => {
    vi.mocked(readAdminSessionToken).mockResolvedValueOnce(
      null,
    );

    const result = await resolveOwnerAccess();

    expect(result).toBe("unauthenticated");

    expect(mockedBackend).not.toHaveBeenCalled();
  });

  it("distinguishes an invalid session from backend downtime", async () => {
    vi.mocked(readAdminSessionToken).mockResolvedValue(
      TOKEN,
    );

    mockedBackend.mockRejectedValueOnce(
      new ApiError({
        status: 401,
        code: "UNAUTHORIZED",
        message: "Session revoked",
      }),
    );

    expect(await resolveOwnerAccess()).toBe(
      "unauthenticated",
    );

    mockedBackend.mockRejectedValueOnce(
      new ApiError({
        status: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Backend unavailable",
      }),
    );

    expect(await resolveOwnerAccess()).toBe(
      "unavailable",
    );
  });
});