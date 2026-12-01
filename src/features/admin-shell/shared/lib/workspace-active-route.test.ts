import { beforeEach, describe, expect, it } from "vitest";

import {
  clearWorkspaceNavigation,
  getWorkspaceActiveRoute,
  getWorkspaceDetail,
  rememberWorkspaceActiveRoute,
  rememberWorkspaceDetail,
  selectWorkspaceSectionRoot,
} from "./workspace-navigation";

beforeEach(() => {
  sessionStorage.clear();
});

describe("workspace active navigation", () => {
  it("resumes product creation without altering its draft", () => {
    rememberWorkspaceActiveRoute("/products/new");

    expect(getWorkspaceActiveRoute("/products")).toBe("/products/new");

    selectWorkspaceSectionRoot("/products");

    expect(getWorkspaceActiveRoute("/products")).toBe("/products");
  });

  it("preserves independent create-draft markers", () => {
    sessionStorage.setItem("bardia.workspace.create-route.v1", "/products/new");

    rememberWorkspaceActiveRoute("/products/new");

    expect(sessionStorage.getItem("bardia.workspace.create-route.v1")).toBe("/products/new");
  });

  it("remembers a product editor", () => {
    rememberWorkspaceActiveRoute("/products/product_123/edit");

    expect(getWorkspaceActiveRoute("/products")).toBe("/products/product_123/edit");
  });

  it("exits a product editor when opening its list", () => {
    rememberWorkspaceDetail("/products/product_123/edit");

    rememberWorkspaceActiveRoute("/products/product_123/edit");

    rememberWorkspaceActiveRoute("/products");

    expect(getWorkspaceActiveRoute("/products")).toBe("/products");

    expect(getWorkspaceDetail("/products")).toBeNull();
  });

  it("remembers order details", () => {
    rememberWorkspaceActiveRoute("/orders/order_123");

    expect(getWorkspaceActiveRoute("/orders")).toBe("/orders/order_123");
  });

  it("explicitly exits order detail", () => {
    rememberWorkspaceActiveRoute("/orders/order_123");

    selectWorkspaceSectionRoot("/orders");

    expect(getWorkspaceActiveRoute("/orders")).toBe("/orders");
  });

  it("remembers an article editor", () => {
    rememberWorkspaceActiveRoute("/blog/articles/article_123");

    expect(getWorkspaceActiveRoute("/blog")).toBe("/blog/articles/article_123");
  });

  it("prefers generation over an older article editor", () => {
    rememberWorkspaceDetail("/blog/articles/article_123");

    rememberWorkspaceActiveRoute("/blog/articles/article_123");

    rememberWorkspaceActiveRoute("/blog/generation");

    expect(getWorkspaceActiveRoute("/blog")).toBe("/blog/generation");

    expect(getWorkspaceDetail("/blog")).toBeNull();
  });

  it("does not mix section memories", () => {
    rememberWorkspaceActiveRoute("/products/p_1/edit");

    rememberWorkspaceActiveRoute("/orders/o_1");

    rememberWorkspaceActiveRoute("/blog/generation");

    expect(getWorkspaceActiveRoute("/products")).toBe("/products/p_1/edit");

    expect(getWorkspaceActiveRoute("/orders")).toBe("/orders/o_1");

    expect(getWorkspaceActiveRoute("/blog")).toBe("/blog/generation");
  });

  it("clears memory on auth boundary", () => {
    rememberWorkspaceActiveRoute("/products/p_1/edit");

    rememberWorkspaceActiveRoute("/orders/o_1");

    rememberWorkspaceActiveRoute("/blog/generation");

    clearWorkspaceNavigation();

    expect(getWorkspaceActiveRoute("/products")).toBeNull();

    expect(getWorkspaceActiveRoute("/orders")).toBeNull();

    expect(getWorkspaceActiveRoute("/blog")).toBeNull();
  });

  it("rejects unsafe paths", () => {
    rememberWorkspaceActiveRoute("//example.com/products/p_1/edit");

    rememberWorkspaceActiveRoute("/orders/o_1/other");

    expect(getWorkspaceActiveRoute("/products")).toBeNull();

    expect(getWorkspaceActiveRoute("/orders")).toBeNull();
  });
});
