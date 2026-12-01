import { describe, expect, it } from "vitest";

import { getAdminPageTitle } from "./navigation";

describe("admin navigation", () => {
  it("resolves the dashboard title", () => {
    expect(getAdminPageTitle("/dashboard")).toBe(
      "داشبورد",
    );
  });

  it("resolves the brands title", () => {
    expect(getAdminPageTitle("/brands")).toBe(
      "برندها",
    );
  });

  it("recognizes nested brand routes", () => {
    expect(
      getAdminPageTitle("/brands/example-brand"),
    ).toBe("برندها");
  });

  it("does not match unrelated route prefixes", () => {
    expect(
      getAdminPageTitle("/brands-old"),
    ).toBe("پنل مدیریت");
  });

  it("uses the fallback title for unknown routes", () => {
    expect(
      getAdminPageTitle("/unknown-section"),
    ).toBe("پنل مدیریت");
  });
});