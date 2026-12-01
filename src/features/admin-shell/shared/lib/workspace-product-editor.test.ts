import { beforeEach, describe, expect, it } from "vitest";

import {
  clearWorkspaceNavigation,
  getWorkspaceProductEditor,
  rememberWorkspaceProductEditor,
} from "./workspace-navigation";

const KEY = "bardia:workspace:product-editor:v1";

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("workspace product editor resume", () => {
  it("remembers a valid edit route", () => {
    rememberWorkspaceProductEditor("/products/product_123/edit");

    expect(getWorkspaceProductEditor("/products")).toBe("/products/product_123/edit");
  });

  it("does not remember the create route", () => {
    rememberWorkspaceProductEditor("/products/new");

    expect(getWorkspaceProductEditor("/products")).toBeNull();
  });

  it("does not remember a list route", () => {
    rememberWorkspaceProductEditor("/products");

    expect(getWorkspaceProductEditor("/products")).toBeNull();
  });

  it("rejects unrelated sections", () => {
    rememberWorkspaceProductEditor("/products/abc/edit");

    expect(getWorkspaceProductEditor("/orders")).toBeNull();
  });

  it("rejects unsafe stored routes", () => {
    window.sessionStorage.setItem(KEY, "//example.com/products/abc/edit");

    expect(getWorkspaceProductEditor("/products")).toBeNull();
  });

  it("clears editor memory at auth boundaries", () => {
    rememberWorkspaceProductEditor("/products/abc/edit");

    clearWorkspaceNavigation();

    expect(getWorkspaceProductEditor("/products")).toBeNull();
  });

  it("does not store edited product data", () => {
    rememberWorkspaceProductEditor("/products/abc/edit");

    expect(window.sessionStorage.getItem(KEY)).toBe("/products/abc/edit");
  });
});
