import { useState, type ReactNode } from "react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { GenerationStudio } from "./generation-studio";

const api = vi.hoisted(() => ({
  createGeneration: vi.fn(),
  fetchJob: vi.fn(),
  updateJob: vi.fn(),
  safeJobError: vi.fn(),
}));

const storage = vi.hoisted(() => ({
  beginRecovery: vi.fn(),
  loadRecovery: vi.fn(),
  saveRecovery: vi.fn(),
  clearRecovery: vi.fn(),
}));

vi.mock("./client", () => api);
vi.mock("./recovery", () => storage);

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("./generation-form", () => ({
  GenerationForm: ({
    disabled,
    onSubmit,
    onClear,
  }: {
    disabled: boolean;
    onSubmit: (input: { topic: string }) => void;
    onClear: () => void;
  }) => {
    const [topic, setTopic] = useState("");

    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit({ topic });
        }}
      >
        <input
          aria-label="موضوع"
          value={topic}
          disabled={disabled}
          onChange={(event) => setTopic(event.target.value)}
        />

        <button type="submit" disabled={disabled}>
          درخواست تولید پیش‌نویس
        </button>

        <button type="button" disabled={disabled} onClick={onClear}>
          پاک‌کردن فرم
        </button>
      </form>
    );
  },
}));

const id = "11111111-1111-4111-8111-111111111111";

const result = (status: string, error_code: string | null = null) => ({
  id,
  status,
  error_code,
  article_id: status === "succeeded" ? id : null,
  available_at: new Date(Date.now() + 60_000).toISOString(),
});

beforeEach(() => {
  storage.loadRecovery.mockReturnValue(null);

  storage.beginRecovery.mockImplementation((input) => ({
    key: id,
    snapshot: input,
  }));

  storage.saveRecovery.mockImplementation(() => undefined);

  storage.clearRecovery.mockImplementation(() => undefined);

  api.safeJobError.mockReturnValue("ارتباط با سرور ممکن نیست.");
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("new AI studio", () => {
  it("keeps the form after failure and allows a fresh request", async () => {
    api.createGeneration
      .mockResolvedValueOnce(result("failed", "AI_NETWORK_ERROR"))
      .mockResolvedValueOnce(result("queued"));

    render(<GenerationStudio recoveryScope="test" />);

    const input = screen.getByRole("textbox", {
      name: "موضوع",
    }) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        value: "موضوع حفظ شود",
      },
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "درخواست تولید پیش‌نویس",
      }),
    );

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("ارتباط"));

    expect(input.value).toBe("موضوع حفظ شود");

    fireEvent.click(
      screen.getByRole("button", {
        name: "درخواست تولید پیش‌نویس",
      }),
    );

    await waitFor(() => expect(api.createGeneration).toHaveBeenCalledTimes(2));
  });

  it("clears the form only with the clear button", () => {
    render(<GenerationStudio recoveryScope="test" />);

    const input = screen.getByRole("textbox", {
      name: "موضوع",
    }) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        value: "پاک شود",
      },
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "پاک‌کردن فرم",
      }),
    );

    expect(
      (
        screen.getByRole("textbox", {
          name: "موضوع",
        }) as HTMLInputElement
      ).value,
    ).toBe("");
  });

  it("displays quota countdown from server time", async () => {
    api.createGeneration.mockResolvedValueOnce(result("retry_waiting", "DAILY_CALL_LIMIT"));

    render(<GenerationStudio recoveryScope="test" />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "درخواست تولید پیش‌نویس",
      }),
    );

    await waitFor(() => expect(screen.getByRole("timer")).toBeTruthy());

    expect(screen.getByText(/سقف روزانه تولید مقاله به پایان/)).toBeTruthy();

    expect(
      screen.getByRole("button", {
        name: "لغو درخواست",
      }),
    ).toBeTruthy();
  });

  it("shows draft after success without clearing inputs", async () => {
    api.createGeneration.mockResolvedValueOnce(result("succeeded"));

    render(<GenerationStudio recoveryScope="test" />);

    fireEvent.change(
      screen.getByRole("textbox", {
        name: "موضوع",
      }),
      {
        target: {
          value: "می‌ماند",
        },
      },
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "درخواست تولید پیش‌نویس",
      }),
    );

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("موفقیت"));

    expect(
      screen.getByRole("region", {
        name: "مقاله تولیدشده",
      }),
    ).toBeTruthy();

    expect(
      (
        screen.getByRole("textbox", {
          name: "موضوع",
        }) as HTMLInputElement
      ).value,
    ).toBe("می‌ماند");
  });

  it("allows cancellation only during an active job", async () => {
    api.createGeneration.mockResolvedValueOnce(result("queued"));

    api.updateJob.mockResolvedValueOnce(result("cancelled"));

    render(<GenerationStudio recoveryScope="test" />);

    expect(
      screen.queryByRole("button", {
        name: "لغو درخواست",
      }),
    ).toBeNull();

    fireEvent.click(
      screen.getByRole("button", {
        name: "درخواست تولید پیش‌نویس",
      }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", {
          name: "لغو درخواست",
        }),
      ).toBeTruthy(),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "لغو درخواست",
      }),
    );

    await waitFor(() => expect(api.updateJob).toHaveBeenCalledWith(id, "cancel"));

    await waitFor(() =>
      expect(
        screen.queryByRole("button", {
          name: "لغو درخواست",
        }),
      ).toBeNull(),
    );
  });
});
