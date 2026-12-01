import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";

import { clearWorkspaceListState, useWorkspaceListState } from "./workspace-list-state";

const PREFIX = "bardia:workspace:list:v1:";

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
});

describe("workspace list state", () => {
  it("preserves list search after remount", async () => {
    const first = renderHook(() => useWorkspaceListState("brands:query", ""));

    act(() => {
      first.result.current[1]("shampoo");
    });

    await waitFor(() => {
      expect(window.sessionStorage.getItem(PREFIX + "brands:query")).toBe('"shampoo"');
    });

    first.unmount();

    const second = renderHook(() => useWorkspaceListState("brands:query", ""));

    await waitFor(() => {
      expect(second.result.current[0]).toBe("shampoo");
    });
  });

  it("isolates different sections", async () => {
    const first = renderHook(() => useWorkspaceListState("brands:query", ""));

    act(() => {
      first.result.current[1]("brand-A");
    });

    await waitFor(() => {
      expect(window.sessionStorage.getItem(PREFIX + "brands:query")).toBe('"brand-A"');
    });

    first.unmount();

    const second = renderHook(() => useWorkspaceListState("categories:query", ""));

    expect(second.result.current[0]).toBe("");

    act(() => {
      second.result.current[1]("category-B");
    });

    await waitFor(() => {
      expect(window.sessionStorage.getItem(PREFIX + "categories:query")).toBe('"category-B"');
    });

    expect(window.sessionStorage.getItem(PREFIX + "brands:query")).toBe('"brand-A"');
  });

  it("does not copy old scope into new scope", async () => {
    const hook = renderHook(({ scope }) => useWorkspaceListState(scope, ""), {
      initialProps: {
        scope: "blog:editorial:authors",
      },
    });

    act(() => {
      hook.result.current[1]("author");
    });

    await waitFor(() => {
      expect(window.sessionStorage.getItem(PREFIX + "blog:editorial:authors")).toBe('"author"');
    });

    hook.rerender({
      scope: "blog:editorial:categories",
    });

    await waitFor(() => {
      expect(hook.result.current[0]).toBe("");
    });

    expect(window.sessionStorage.getItem(PREFIX + "blog:editorial:categories")).not.toBe(
      '"author"',
    );
  });

  it("restores supported object filters", async () => {
    const initial = {
      q: "",
      page: 1,
      limit: 20,
      sort: "newest",
    };

    window.sessionStorage.setItem(
      PREFIX + "blog:filters",
      JSON.stringify({
        q: "hello",
        page: 3,
        limit: 20,
        sort: "oldest",
      }),
    );

    const hook = renderHook(() => useWorkspaceListState("blog:filters", initial));

    await waitFor(() => {
      expect(hook.result.current[0]).toEqual({
        q: "hello",
        page: 3,
        limit: 20,
        sort: "oldest",
      });
    });
  });

  it("rejects malformed saved state", async () => {
    window.sessionStorage.setItem(PREFIX + "brands:page", JSON.stringify("wrong-type"));

    const hook = renderHook(() => useWorkspaceListState("brands:page", 1));

    await waitFor(() => {
      expect(hook.result.current[0]).toBe(1);
    });
  });

  it("removes workspace list keys only", () => {
    window.sessionStorage.setItem(PREFIX + "brands:query", '"test"');

    window.sessionStorage.setItem("unrelated:preference", "keep");

    clearWorkspaceListState();

    expect(window.sessionStorage.getItem(PREFIX + "brands:query")).toBeNull();

    expect(window.sessionStorage.getItem("unrelated:preference")).toBe("keep");
  });
});
