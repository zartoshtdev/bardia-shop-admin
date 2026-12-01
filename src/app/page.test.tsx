import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));

vi.mock(
  "@/features/auth/server/owner-auth-service",
  () => ({
    resolveOwnerAccess: vi.fn(),
  }),
);

import Home from "./page";

import { resolveOwnerAccess } from "@/features/auth/server/owner-auth-service";

const mockedAccess = vi.mocked(resolveOwnerAccess);

afterEach(() => {
  vi.clearAllMocks();
});

describe("home routing", () => {
  it("redirects unauthenticated users to login", async () => {
    mockedAccess.mockResolvedValue("unauthenticated");

    await expect(Home()).rejects.toThrow(
      "REDIRECT:/login",
    );
  });

  it("redirects authenticated users to dashboard", async () => {
    mockedAccess.mockResolvedValue("authenticated");

    await expect(Home()).rejects.toThrow(
      "REDIRECT:/dashboard",
    );
  });

  it("does not redirect during temporary verification failure", async () => {
    mockedAccess.mockResolvedValue("unavailable");

    const result = await Home();

    expect(result).toBeTruthy();
  });
});