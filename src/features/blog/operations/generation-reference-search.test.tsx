import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { useState } from "react";
import { browserApi } from "@/shared/lib/api/browser-client";
import { ReferenceSelect } from "../articles/reference-select";
import { clearGenerationForm } from "./generation-form-persistence";

vi.mock("@/shared/lib/api/browser-client", () => ({
  browserApi: vi.fn(),
}));

const author = {
  id: "11111111-1111-4111-8111-111111111111",
  display_name: "مینا احمدی",
};

const category = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "لوازم خانگی",
};

const originalOnline = Object.getOwnPropertyDescriptor(navigator, "onLine");

function Fixture({ kind }: { kind: "authors" | "categories" }) {
  const [id, setId] = useState("");

  return (
    <>
      <ReferenceSelect
        singleInput
        kind={kind}
        label={kind === "authors" ? "نویسنده" : "دسته‌بندی"}
        value={id}
        onChange={setId}
      />

      <output data-testid="id">{id}</output>
    </>
  );
}

beforeEach(() => {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value: true,
  });

  vi.mocked(browserApi).mockImplementation(
    async (url: string) =>
      ({
        items: url.includes("article-authors") ? [author] : [category],
        total: 1,
        page: 1,
        limit: 100,
        pages: 1,
      }) as never,
  );
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  window.localStorage.clear();

  if (originalOnline) {
    Object.defineProperty(navigator, "onLine", originalOnline);
  } else {
    Reflect.deleteProperty(navigator, "onLine");
  }
});

describe("AI author/category single-field search", () => {
  it("searches an author without a second select", async () => {
    const first = render(<Fixture kind="authors" />);

    const field = screen.getByRole("combobox", { name: "نویسنده" });

    fireEvent.focus(field);

    fireEvent.change(field, {
      target: {
        value: "مینا",
      },
    });

    fireEvent.click(await screen.findByRole("option", { name: "مینا احمدی" }));

    expect(screen.getByTestId("id").textContent).toBe(author.id);

    expect((field as HTMLInputElement).value).toBe("مینا احمدی");

    expect(screen.queryByText("بدون محدودیت")).toBeNull();

    expect(
      vi
        .mocked(browserApi)
        .mock.calls.some(
          ([url]) => new URL(url, "http://example.test").searchParams.get("q") === "مینا",
        ),
    ).toBe(true);

    first.unmount();

    // Selected display name survives remount.
    render(
      <ReferenceSelect
        singleInput
        kind="authors"
        label="نویسنده"
        value={author.id}
        onChange={() => undefined}
      />,
    );

    await waitFor(() =>
      expect((screen.getByRole("combobox", { name: "نویسنده" }) as HTMLInputElement).value).toBe(
        "مینا احمدی",
      ),
    );
  });

  it("searches and selects a category", async () => {
    render(<Fixture kind="categories" />);

    const field = screen.getByRole("combobox", { name: "دسته‌بندی" });

    fireEvent.focus(field);

    fireEvent.change(field, {
      target: {
        value: "لوازم",
      },
    });

    fireEvent.click(await screen.findByRole("option", { name: "لوازم خانگی" }));

    expect(screen.getByTestId("id").textContent).toBe(category.id);
  });

  it("does not search while offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: false,
    });

    render(<Fixture kind="authors" />);

    fireEvent.focus(screen.getByRole("combobox", { name: "نویسنده" }));

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      expect.stringContaining("اینترنت قطع"),
    );

    expect(browserApi).not.toHaveBeenCalled();
  });

  it("clears search text only after explicit clear", () => {
    render(<Fixture kind="authors" />);

    const field = screen.getByRole("combobox", { name: "نویسنده" }) as HTMLInputElement;

    fireEvent.change(field, {
      target: {
        value: "جست‌وجوی ناتمام",
      },
    });

    expect(field.value).toBe("جست‌وجوی ناتمام");

    act(() => {
      clearGenerationForm();
    });

    expect(field.value).toBe("");
  });
});
