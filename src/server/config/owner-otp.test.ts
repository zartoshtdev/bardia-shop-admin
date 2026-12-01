// @vitest-environment node

import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { isOwnerOtpEnabled } from "./owner-otp";

describe("isOwnerOtpEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is on unless the setting is exactly false", () => {
    expect(isOwnerOtpEnabled()).toBe(true);

    vi.stubEnv("OWNER_OTP_ENABLED", "true");
    expect(isOwnerOtpEnabled()).toBe(true);

    vi.stubEnv("OWNER_OTP_ENABLED", "false");
    expect(isOwnerOtpEnabled()).toBe(false);
  });
});
