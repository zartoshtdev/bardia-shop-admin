import { useState } from "react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { browserApi } from "@/shared/lib/api/browser-client";
import { ReferenceSelect } from "../reference-select";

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
  name: "لوازم خانگی",
};

function Fixture({
  kind,
  scope,
  initial = "",
}: {
  kind: "authors" | "categories";
  scope: "generation" | "articles-filter" | "articles-edit";
  initial?: string;
}) {
  const [id, setId] = useState(initial);

  return (
    <>
      <ReferenceSelect
        singleInput
        searchScope={scope}
        kind={kind}
        label={kind === "authors" ? "نویسنده" : "دسته‌بندی"}
        value={id}
        onChange={setId}
      />

      <output data-testid="selected">{id}</output>
    </>
  );
}

beforeEach(() => {
  vi.mocked(browserApi).mockImplementation(
    async (url: string) =>
      ({
        items: url.includes("authors") ? [author] : [category],
        page: 1,
        pages: 1,
        limit: 100,
        total: 1,
      }) as never,
  );
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  window.localStorage.clear();
});

describe("Shared single-input author/category selector", () => {
  it("searches an author without a second dropdown", async () => {
    render(<Fixture kind="authors" scope="articles-filter" />);

    const input = screen.getByRole("combobox", { name: "نویسنده" }) as HTMLInputElement;

    expect(input.placeholder).toBe("جست‌وجوی نویسنده...");

    expect(document.querySelector("select")).toBeNull();

    expect(screen.queryByText("بدون محدودیت")).toBeNull();

    fireEvent.focus(input);

    fireEvent.change(input, {
      target: {
        value: "مینا",
      },
    });

    await waitFor(
      () => {
        expect(
          vi
            .mocked(browserApi)
            .mock.calls.some(
              ([url]) => new URL(url, "http://example.test").searchParams.get("q") === "مینا",
            ),
        ).toBe(true);
      },
      { timeout: 4000 },
    );

    fireEvent.click(await screen.findByRole("option", { name: "مینا احمدی" }));

    expect(screen.getByTestId("selected").textContent).toBe(author.id);

    expect(input.value).toBe(author.display_name);
  });

  it("uses the correct category placeholder", async () => {
    render(<Fixture kind="categories" scope="articles-filter" />);

    const input = screen.getByRole("combobox", { name: "دسته‌بندی" }) as HTMLInputElement;

    expect(input.placeholder).toBe("جست‌وجوی دسته‌بندی...");

    fireEvent.focus(input);

    fireEvent.change(input, {
      target: {
        value: "لوازم",
      },
    });

    fireEvent.click(await screen.findByRole("option", { name: "لوازم خانگی" }));

    expect(screen.getByTestId("selected").textContent).toBe(category.id);

    fireEvent.click(screen.getByRole("button", { name: "پاک‌کردن دسته‌بندی" }));

    expect(screen.getByTestId("selected").textContent).toBe("");

    expect(input.value).toBe("");
  });

  it("preserves an existing author ID while editing search text", async () => {
    render(<Fixture kind="authors" scope="articles-edit" initial={author.id} />);

    const input = screen.getByRole("combobox", { name: "نویسنده" }) as HTMLInputElement;

    await waitFor(() => {
      expect(input.value).toBe("مینا احمدی");
    });

    fireEvent.change(input, {
      target: {
        value: "نام جدید",
      },
    });

    expect(screen.getByTestId("selected").textContent).toBe(author.id);

    expect(screen.getByText(/انتخاب قبلی حفظ می‌شود/)).toBeTruthy();
  });

  it("does not overwrite the AI generation search draft", async () => {
    const key = "bardia:blog:generation:reference-query:v1:authors";

    window.localStorage.setItem(key, "موضوع ذخیره‌شده");

    render(<Fixture kind="authors" scope="articles-filter" />);

    const input = screen.getByRole("combobox", { name: "نویسنده" }) as HTMLInputElement;

    fireEvent.focus(input);

    fireEvent.change(input, {
      target: {
        value: "مینا",
      },
    });

    expect(window.localStorage.getItem(key)).toBe("موضوع ذخیره‌شده");
  });
});
