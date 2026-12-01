import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { GenerationForm } from "./generation-form";

import { GENERATION_FORM_KEY, readGenerationForm } from "./generation-form-persistence";

vi.mock("../articles/reference-select", () => ({
  ReferenceSelect: ({
    label,
    value,
    onChange,
    disabled,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <label>
      {label}
      <input value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  ),
}));

vi.mock("./generation-product-picker", () => ({
  GenerationProductPicker: ({
    value,
    onChange,
    disabled,
  }: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <label>
      محصول
      <input value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  ),
}));

vi.mock("../articles/content-pickers", () => ({
  BlogImagePicker: ({
    value,
    onChange,
    disabled,
  }: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <label>
      شناسه تصویر
      <input value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  ),
}));

afterEach(() => {
  cleanup();

  window.localStorage.removeItem(GENERATION_FORM_KEY);

  vi.clearAllMocks();
});

function mount(onClear = vi.fn()) {
  return render(<GenerationForm disabled={false} onClear={onClear} onSubmit={vi.fn()} />);
}

describe("GenerationForm durable editing", () => {
  it("keeps edited fields across unmount and remount", async () => {
    const first = mount();

    fireEvent.change(screen.getByLabelText(/موضوع مقاله/), {
      target: { value: "متن پایدار" },
    });

    fireEvent.change(screen.getByLabelText(/کلیدواژه‌ها/), {
      target: {
        value: "واژه اول\nواژه دوم",
      },
    });

    fireEvent.change(screen.getByLabelText(/نویسنده فعال/), {
      target: { value: "author-1" },
    });

    await waitFor(() => {
      expect(readGenerationForm()?.topic).toBe("متن پایدار");
    });

    first.unmount();

    mount();

    await waitFor(() => {
      expect((screen.getByLabelText(/موضوع مقاله/) as HTMLInputElement).value).toBe("متن پایدار");

      expect((screen.getByLabelText(/کلیدواژه‌ها/) as HTMLTextAreaElement).value).toBe(
        "واژه اول\nواژه دوم",
      );

      expect((screen.getByLabelText(/نویسنده فعال/) as HTMLInputElement).value).toBe("author-1");
    });
  });

  it("clears stored values only with the clear button", async () => {
    const onClear = vi.fn();

    mount(onClear);

    fireEvent.change(screen.getByLabelText(/موضوع مقاله/), {
      target: {
        value: "تا پاک نکردم بماند",
      },
    });

    await waitFor(() => {
      expect(readGenerationForm()?.topic).toBe("تا پاک نکردم بماند");
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "پاک‌کردن فرم",
      }),
    );

    await waitFor(() => {
      expect(onClear).toHaveBeenCalledTimes(1);
    });

    expect(readGenerationForm()).toBeNull();

    expect((screen.getByLabelText(/موضوع مقاله/) as HTMLInputElement).value).toBe("");
  });
});
