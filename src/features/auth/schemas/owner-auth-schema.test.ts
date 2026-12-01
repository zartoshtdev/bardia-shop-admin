import { describe, expect, it } from "vitest";

import {
  ownerLoginSchema,
  ownerOtpRequestSchema,
  ownerSetPasswordSchema,
} from "./owner-auth-schema";

const phone = "09123456789";

describe("owner auth validation", () => {
  it("enforces password length boundaries", () => {
    const check = (length: number) =>
      ownerLoginSchema.safeParse({
        phone,
        password: "a".repeat(length),
      }).success;

    expect(check(14)).toBe(false);
    expect(check(15)).toBe(true);
    expect(check(128)).toBe(true);
    expect(check(129)).toBe(false);
  });

  it("does not change password whitespace", () => {
    const password = " abcdefghijklmno ";

    const result = ownerLoginSchema.parse({
      phone,
      password,
    });

    expect(result.password).toBe(password);
  });

  it("normalizes Persian digits in mobile numbers", () => {
    const result = ownerLoginSchema.parse({
      phone: "۰۹۱۲۳۴۵۶۷۸۹",
      password: "a".repeat(15),
    });

    expect(result.phone).toBe(phone);
  });

  it("supports the +98 mobile format", () => {
    const result = ownerLoginSchema.parse({
      phone: "+989123456789",
      password: "a".repeat(15),
    });

    expect(result.phone).toBe(phone);
  });

  it("normalizes Persian and Arabic OTP digits", () => {
    const result = ownerSetPasswordSchema.parse({
      purpose: "owner-password",
      challenge_id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      code: "۱۲٣٤۵۶",
      password: "a".repeat(15),
    });

    expect(result.code).toBe("123456");
  });

  it("rejects unsupported OTP purposes", () => {
    expect(
      ownerOtpRequestSchema.safeParse({
        purpose: "login",
      }).success,
    ).toBe(false);
  });

  it("rejects unexpected backend request fields", () => {
    expect(
      ownerSetPasswordSchema.safeParse({
        purpose: "owner-password",
        challenge_id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        code: "123456",
        password: "a".repeat(15),
        confirm_password: "a".repeat(15),
      }).success,
    ).toBe(false);
  });
});