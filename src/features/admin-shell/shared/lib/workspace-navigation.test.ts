import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearWorkspaceNavigation,
  getWorkspaceLocation,
  rememberWorkspaceLocation,
} from "./workspace-navigation";

function mockSessionStorage() {
  const entries = new Map<string, string>();

  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,

    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },

    removeItem: (key: string) => {
      entries.delete(key);
    },
  };

  vi.stubGlobal("window", {
    sessionStorage: storage,
  });

  return entries;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("workspace list navigation", () => {
  it("remembers independent filtered list locations", () => {
    mockSessionStorage();

    rememberWorkspaceLocation("/products", "q=shampoo&page=3");

    rememberWorkspaceLocation("/orders", "status=paid&page=2");

    expect(getWorkspaceLocation("/products")).toBe("/products?q=shampoo&page=3");

    expect(getWorkspaceLocation("/orders")).toBe("/orders?status=paid&page=2");
  });

  it("does not remember editor/create routes", () => {
    mockSessionStorage();

    rememberWorkspaceLocation("/products/new", "");

    rememberWorkspaceLocation("/products/123/edit", "");

    expect(getWorkspaceLocation("/products")).toBeNull();
  });

  it("supports blog lists and inventory sections", () => {
    mockSessionStorage();

    rememberWorkspaceLocation("/blog/articles", "page=4");

    rememberWorkspaceLocation("/inventory/history", "lot_id=abc");

    expect(getWorkspaceLocation("/blog")).toBe("/blog/articles?page=4");

    expect(getWorkspaceLocation("/inventory/history")).toBe("/inventory/history?lot_id=abc");
  });

  it("clears memory on authentication boundaries", () => {
    mockSessionStorage();

    rememberWorkspaceLocation("/products", "page=7");

    clearWorkspaceNavigation();

    expect(getWorkspaceLocation("/products")).toBeNull();
  });

  it("rejects cross-origin or mismatched routes", () => {
    const entries = mockSessionStorage();

    entries.set(
      "bardia:workspace:navigation:v1",
      JSON.stringify({
        "/products": "//evil.example/other",
        "/orders": "/products?page=5",
      }),
    );

    expect(getWorkspaceLocation("/products")).toBeNull();

    expect(getWorkspaceLocation("/orders")).toBeNull();
  });
});
