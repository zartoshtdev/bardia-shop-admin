import { useState } from "react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { ApiError } from "@/shared/lib/api/api-error";
import { uploadProductImage } from "@/features/products/api/media-api";

import { GenerationCoverPicker } from "./generation-cover-picker";
import { explainGenerationCoverUploadError } from "./generation-cover-upload";
import { GenerationForm } from "./generation-form";

vi.mock("@/features/products/api/media-api", () => ({
  uploadProductImage: vi.fn(),
  MediaValidationError: class MediaValidationError extends Error {},
}));

vi.mock("../articles/reference-select", () => ({
  ReferenceSelect: ({ label, onChange }: { label: string; onChange: (id: string) => void }) => (
    <button type="button" onClick={() => onChange("11111111-1111-4111-8111-111111111111")}>
      {label}
    </button>
  ),
}));

vi.mock("./generation-product-picker", () => ({
  GenerationProductPicker: () => null,
}));

const coverId = "22222222-2222-4222-8222-222222222222";

const picture = (name = "cover.png", type = "image/png") =>
  new File(["x".repeat(32)], name, { type });

function PickerHarness() {
  const [file, setFile] = useState<File | null>(null);

  return (
    <GenerationCoverPicker
      file={file}
      mediaId=""
      disabled={false}
      onSelect={setFile}
      onRemove={() => setFile(null)}
    />
  );
}

function readyForm(onSubmit: (input: unknown) => void) {
  render(<GenerationForm disabled={false} onSubmit={onSubmit} />);

  fireEvent.change(
    screen.getByRole("textbox", {
      name: /موضوع مقاله/,
    }),
    {
      target: {
        value: "راهنمای خرید",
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
}

function submit() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "درخواست تولید پیش‌نویس",
    }),
  );
}

beforeEach(() => {
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:preview"),
  });

  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("AI generation featured image", () => {
  it("previews, replaces and removes one image", async () => {
    render(<PickerHarness />);

    const input = screen.getByLabelText("انتخاب تصویر شاخص");

    fireEvent.change(input, {
      target: {
        files: [picture("first.png")],
      },
    });

    await waitFor(() => {
      expect(
        screen
          .getByRole("img", {
            name: "پیش‌نمایش تصویر شاخص",
          })
          .getAttribute("src"),
      ).toBe("blob:preview");
    });

    fireEvent.change(input, {
      target: {
        files: [picture("second.png")],
      },
    });

    expect(screen.getByText("second.png")).toBeTruthy();

    expect(screen.queryByText("first.png")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", {
        name: "حذف تصویر شاخص",
      }),
    );

    expect(
      screen.queryByRole("img", {
        name: "پیش‌نمایش تصویر شاخص",
      }),
    ).toBeNull();

    expect(URL.revokeObjectURL).toHaveBeenCalled();

    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it("rejects unsupported formats", () => {
    render(<PickerHarness />);

    fireEvent.change(screen.getByLabelText("انتخاب تصویر شاخص"), {
      target: {
        files: [picture("bad.svg", "image/svg+xml")],
      },
    });

    expect(screen.getByRole("alert").textContent).toContain("فرمت");
  });

  it("does not upload on selection alone", () => {
    readyForm(vi.fn());

    fireEvent.change(screen.getByLabelText("انتخاب تصویر شاخص"), {
      target: {
        files: [picture()],
      },
    });

    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it("uploads before requesting generation", async () => {
    const onSubmit = vi.fn();

    readyForm(onSubmit);

    fireEvent.change(screen.getByLabelText("انتخاب تصویر شاخص"), {
      target: {
        files: [picture()],
      },
    });

    let resolveUpload!: (value: Awaited<ReturnType<typeof uploadProductImage>>) => void;

    vi.mocked(uploadProductImage).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveUpload = resolve;
        }),
    );

    submit();

    expect(uploadProductImage).toHaveBeenCalledTimes(1);

    expect(onSubmit).not.toHaveBeenCalled();

    resolveUpload({
      id: coverId,
      mime: "image/png",
      size: 32,
      url: `/api/media/${coverId}`,
    });

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          cover_media_id: coverId,
        }),
      );
    });
  });

  it("reports upload failure without generating", async () => {
    const onSubmit = vi.fn();

    readyForm(onSubmit);

    fireEvent.change(screen.getByLabelText("انتخاب تصویر شاخص"), {
      target: {
        files: [picture()],
      },
    });

    vi.mocked(uploadProductImage).mockRejectedValueOnce(
      new ApiError({
        status: 503,
      }),
    );

    submit();

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("آپلود تصویر شاخص");
    });

    expect(screen.getByRole("alert").textContent).toContain("سرور");

    expect(onSubmit).not.toHaveBeenCalled();

    expect(screen.getByText("cover.png")).toBeTruthy();
  });

  it("generates directly without a cover", async () => {
    const onSubmit = vi.fn();

    readyForm(onSubmit);

    submit();

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          cover_media_id: null,
        }),
      );
    });

    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it("distinguishes upload timeout from generation error", () => {
    const message = explainGenerationCoverUploadError(
      new ApiError({
        status: null,
        code: "TIMEOUT",
      }),
    );

    expect(message).toContain("نتیجه ذخیره تصویر نامشخص است");

    expect(message).toContain("تولید مقاله آغاز نشد");
  });
});
