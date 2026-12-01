import { describe, expect, it, vi } from "vitest";
import type { NextResponse } from "next/server";

vi.mock("server-only", () => ({}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

import {
  clearAdminSessionCookie,
  getAdminCookieName,
  setAdminSessionCookie,
} from "./admin-session";

function mockResponse() {
  const set = vi.fn();

  return {
    response: {
      cookies: { set },
    } as unknown as NextResponse,
    set,
  };
}

describe("administrator session cookies", () => {
  const token = "a".repeat(43);

  it("stores the token in an HttpOnly cookie", () => {
    const { response, set } = mockResponse();

    setAdminSessionCookie(response, token, 3600);

    expect(set).toHaveBeenCalledWith(
      getAdminCookieName(),
      token,
      expect.objectContaining({
        httpOnly: true,
        sameSite: "strict",
        path: "/",
        maxAge: 3600,
      }),
    );
  });

  it("caps session lifetime at twelve hours", () => {
    const { response, set } = mockResponse();

    setAdminSessionCookie(response, token, 86_400);

    expect(set).toHaveBeenCalledWith(
      getAdminCookieName(),
      token,
      expect.objectContaining({
        maxAge: 43_200,
      }),
    );
  });

  it("rejects malformed tokens", () => {
    const { response } = mockResponse();

    expect(() =>
      setAdminSessionCookie(response, "not-a-token", 3600),
    ).toThrow();
  });

  it("clears the session cookie", () => {
    const { response, set } = mockResponse();

    clearAdminSessionCookie(response);

    expect(set).toHaveBeenCalledWith(
      getAdminCookieName(),
      "",
      expect.objectContaining({
        httpOnly: true,
        maxAge: 0,
      }),
    );
  });
});