import { beforeEach, describe, expect, it } from "vitest";

import {
  clearWorkspaceNavigation,
  rememberWorkspaceDetail,
  getWorkspaceDetail,
  syncWorkspaceDetailNavigation,
} from "./workspace-navigation";

beforeEach(() => {
  sessionStorage.clear();
});

describe("workspace detail navigation", () => {
  it("remembers a product editor", () => {
    rememberWorkspaceDetail("/products/abc_123/edit");

    expect(getWorkspaceDetail("/products")).toBe("/products/abc_123/edit");
  });

  it("remembers an order detail", () => {
    rememberWorkspaceDetail("/orders/order_123");

    expect(getWorkspaceDetail("/orders")).toBe("/orders/order_123");
  });

  it("remembers an article editor", () => {
    rememberWorkspaceDetail("/blog/articles/article_123");

    expect(getWorkspaceDetail("/blog")).toBe("/blog/articles/article_123");
  });

  it("does not remember creation routes", () => {
    rememberWorkspaceDetail("/products/new");
    rememberWorkspaceDetail("/blog/articles/new");

    expect(getWorkspaceDetail("/products")).toBeNull();

    expect(getWorkspaceDetail("/blog")).toBeNull();
  });

  it("preserves a product detail on section switch", () => {
    rememberWorkspaceDetail("/products/abc/edit");

    syncWorkspaceDetailNavigation("/products/abc/edit", "/orders");

    expect(getWorkspaceDetail("/products")).toBe("/products/abc/edit");
  });

  it("clears product editor after entering its list", () => {
    rememberWorkspaceDetail("/products/abc/edit");

    syncWorkspaceDetailNavigation("/products/abc/edit", "/products");

    expect(getWorkspaceDetail("/products")).toBeNull();
  });

  it("clears an order after returning to orders list", () => {
    rememberWorkspaceDetail("/orders/abc");

    syncWorkspaceDetailNavigation("/orders/abc", "/orders");

    expect(getWorkspaceDetail("/orders")).toBeNull();
  });

  it("clears article detail after returning to articles", () => {
    rememberWorkspaceDetail("/blog/articles/abc");

    syncWorkspaceDetailNavigation("/blog/articles/abc", "/blog/articles");

    expect(getWorkspaceDetail("/blog")).toBeNull();
  });

  it("does not mix independent detail sections", () => {
    rememberWorkspaceDetail("/products/abc/edit");

    rememberWorkspaceDetail("/orders/xyz");

    expect(getWorkspaceDetail("/products")).toBe("/products/abc/edit");

    expect(getWorkspaceDetail("/orders")).toBe("/orders/xyz");
  });

  it("rejects unsafe detail URLs", () => {
    rememberWorkspaceDetail("//example.com/products/abc/edit");

    rememberWorkspaceDetail("/orders/abc/adjust");

    expect(getWorkspaceDetail("/products")).toBeNull();

    expect(getWorkspaceDetail("/orders")).toBeNull();
  });

  it("clears all detail memory on logout", () => {
    rememberWorkspaceDetail("/products/abc/edit");

    rememberWorkspaceDetail("/orders/xyz");

    rememberWorkspaceDetail("/blog/articles/article_1");

    clearWorkspaceNavigation();

    expect(getWorkspaceDetail("/products")).toBeNull();

    expect(getWorkspaceDetail("/orders")).toBeNull();

    expect(getWorkspaceDetail("/blog")).toBeNull();
  });
});
