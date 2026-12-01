import { describe, expect, it } from "vitest";
import { toAsciiDigits } from "./digits";

describe("toAsciiDigits", () => {
  it("converts Persian digits to ASCII", () => {
    expect(toAsciiDigits("۰۱۲۳۴۵۶۷۸۹")).toBe(
      "0123456789",
    );
  });

  it("converts Arabic digits to ASCII", () => {
    expect(toAsciiDigits("٠١٢٣٤٥٦٧٨٩")).toBe(
      "0123456789",
    );
  });

  it("supports mixed Persian and Arabic digits", () => {
    expect(toAsciiDigits("۰۱۲-٣٤٥")).toBe(
      "012-345",
    );
  });

  it("preserves existing ASCII digits", () => {
    expect(toAsciiDigits("09123456789")).toBe(
      "09123456789",
    );
  });

  it("preserves surrounding text", () => {
    expect(
      toAsciiDigits("OTP: ۱۲۳ ٤٥٦"),
    ).toBe("OTP: 123 456");
  });
});