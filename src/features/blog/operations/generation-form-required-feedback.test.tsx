import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { GenerationForm } from "./generation-form";

vi.mock("../articles/content-pickers", () => ({
  BlogImagePicker: () => null,
}));

vi.mock("./generation-cover-picker", () => ({
  GenerationCoverPicker: () => null,
}));

vi.mock("./generation-product-picker", () => ({
  GenerationProductPicker: () => null,
}));

vi.mock("../articles/reference-select", () => ({
  ReferenceSelect: ({ label, onChange }: { label: string; onChange: (id: string) => void }) => (
    <button type="button" onClick={() => onChange("11111111-1111-4111-8111-111111111111")}>
      {label}
    </button>
  ),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function setup() {
  const onSubmit = vi.fn();

  render(<GenerationForm disabled={false} onSubmit={onSubmit} />);

  const button = screen.getByRole("button", {
    name: "درخواست تولید پیش‌نویس",
  });

  return { button, onSubmit };
}

describe("generation form required-field feedback", () => {
  it("shows missing fields in Persian", () => {
    const { button, onSubmit } = setup();

    fireEvent.click(button);

    const alert = screen.getByRole("alert");

    expect(alert.textContent).toBe("برای درخواست تولید، فیلدهای اجباری را پر کنید.");

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows a small spinner beside an error on retry", async () => {
    const { button, onSubmit } = setup();

    fireEvent.click(button);
    fireEvent.click(button);

    const alert = screen.getByRole("alert");

    expect(alert.querySelector(".animate-spin")).not.toBeNull();

    await waitFor(
      () => {
        expect(screen.getByRole("alert").querySelector(".animate-spin")).toBeNull();
      },
      { timeout: 1500 },
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits when all required fields are filled", async () => {
    const { button, onSubmit } = setup();

    fireEvent.change(
      screen.getByRole("textbox", {
        name: /موضوع مقاله/,
      }),
      {
        target: {
          value: "راهنمای خرید محصولات پوستی",
        },
      },
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /نویسنده فعال/,
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /دسته‌بندی فعال/,
      }),
    );

    fireEvent.click(button);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    expect(screen.queryByRole("alert")).toBeNull();
  });
});
