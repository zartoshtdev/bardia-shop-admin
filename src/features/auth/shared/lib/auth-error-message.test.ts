import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/api-error";

import { getOwnerAuthErrorMessage } from "./auth-error-message";

describe("getOwnerAuthErrorMessage", () => {
  it("says that owner codes are off instead of asking to start over", () => {
    const error = new ApiError({
      status: 403,
      code: "OWNER_OTP_DISABLED",
    });

    for (const operation of ["otp", "password"] as const) {
      expect(getOwnerAuthErrorMessage(error, operation)).toContain("غیرفعال");
    }
  });

  it("keeps the start-over message for other refusals while setting a password", () => {
    const error = new ApiError({ status: 403 });

    expect(getOwnerAuthErrorMessage(error, "password")).toContain("دوباره شروع کنید");
  });
});
