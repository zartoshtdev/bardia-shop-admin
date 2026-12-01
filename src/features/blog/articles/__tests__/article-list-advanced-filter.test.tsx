import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { ArticleList } from "../article-list";
import { getArticles } from "../client";
import { browserApi } from "@/shared/lib/api/browser-client";

vi.mock("../client", () => ({
  getArticles: vi.fn(),
}));

vi.mock("@/shared/lib/api/browser-client", () => ({
  browserApi: vi.fn(),
}));

vi.mock("../../operations/generation-connectivity", () => ({
  isBrowserOffline: () => false,
}));

const author = {
  id: "11111111-1111-4111-8111-111111111111",
  display_name: "مینا احمدی",
};

const category = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "آشپزخانه",
};

function row(title: string) {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    title,
    slug: "article",
    status: "draft",
    updated_at: "2026-11-01T12:00:00.000Z",
    version: 1,
    excerpt: "توضیح نمونه",
  };
}

beforeEach(() => {
  vi.mocked(browserApi).mockImplementation(async (url: string) => {
    const target = new URL(url, "http://test.local");

    const q = target.searchParams.get("q") || "";

    const items = target.pathname.includes("article-authors")
      ? q.includes("مینا")
        ? [author]
        : []
      : q.includes("آشپز")
        ? [category]
        : [];

    return {
      items,
      total: items.length,
      page: 1,
      pages: items.length ? 1 : 0,
      limit: 100,
    } as never;
  });

  vi.mocked(getArticles).mockImplementation(async (query) => {
    const items =
      query.author_id === author.id
        ? [row("مقاله نویسنده")]
        : query.category_id === category.id
          ? [row("مقاله دسته‌بندی")]
          : [row("مقاله عمومی")];

    return {
      items,
      total: 1,
      page: 1,
      pages: 1,
      limit: 20,
    } as never;
  });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  window.localStorage.clear();
});

describe("Advanced article filters", () => {
  it("shows no results for an unknown author", async () => {
    render(<ArticleList />);

    const input = screen.getByRole("combobox", { name: "نویسنده" });

    fireEvent.focus(input);

    fireEvent.change(input, {
      target: {
        value: "نام‌ناموجود",
      },
    });

    await waitFor(
      () => {
        expect(screen.getAllByText("نتیجه‌ای یافت نشد.").length).toBeGreaterThan(0);

        expect(screen.queryByText("مقاله عمومی")).toBeNull();
      },
      {
        timeout: 4000,
      },
    );
  });

  it("filters by author while typing", async () => {
    render(<ArticleList />);

    const input = screen.getByRole("combobox", { name: "نویسنده" });

    fireEvent.focus(input);

    fireEvent.change(input, {
      target: {
        value: "مینا",
      },
    });

    await waitFor(
      () => {
        expect(
          vi.mocked(getArticles).mock.calls.some(([query]) => query.author_id === author.id),
        ).toBe(true);

        expect(screen.getByText("مقاله نویسنده")).toBeTruthy();
      },
      {
        timeout: 4000,
      },
    );
  });

  it("filters by category while typing", async () => {
    render(<ArticleList />);

    const input = screen.getByRole("combobox", { name: "دسته‌بندی" });

    fireEvent.focus(input);

    fireEvent.change(input, {
      target: {
        value: "آشپز",
      },
    });

    await waitFor(
      () => {
        expect(
          vi.mocked(getArticles).mock.calls.some(([query]) => query.category_id === category.id),
        ).toBe(true);

        expect(screen.getByText("مقاله دسته‌بندی")).toBeTruthy();
      },
      {
        timeout: 4000,
      },
    );
  });
});
