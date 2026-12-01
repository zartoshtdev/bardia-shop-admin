import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { useState } from "react";
import { GenerationStudio } from "./generation-studio";

const api = vi.hoisted(() => ({
  createGeneration: vi.fn(),
  fetchJob: vi.fn(),
  updateJob: vi.fn(),
  safeJobError: vi.fn(() => "خطای ارتباط با سرور."),
}));

const storage = vi.hoisted(() => ({
  beginRecovery: vi.fn(),
  loadRecovery: vi.fn(),
  saveRecovery: vi.fn(),
  clearRecovery: vi.fn(),
}));

vi.mock("./client", () => api);
vi.mock("./recovery", () => storage);

vi.mock("./generation-form", () => ({
  GenerationForm: ({
    disabled,
    onSubmit,
  }: {
    disabled: boolean;
    onSubmit: (value: { topic: string }) => void;
  }) => {
    const [topic] = useState("مقاله نمونه");

    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit({ topic });
        }}
      >
        <button type="submit" disabled={disabled}>
          درخواست تولید پیش‌نویس
        </button>
      </form>
    );
  },
}));

const id = "11111111-1111-4111-8111-111111111111";

const snapshot = {
  topic: "نمونه",
};

const job = {
  id,
  status: "queued",
  error_code: null,
  article_id: null,
  available_at: new Date(Date.now() + 60_000).toISOString(),
};

const originalOnline = Object.getOwnPropertyDescriptor(navigator, "onLine");

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value,
  });

  window.dispatchEvent(new Event(value ? "online" : "offline"));
}

beforeEach(() => {
  setOnline(true);

  storage.loadRecovery.mockReturnValue(null);

  storage.beginRecovery.mockImplementation((value) => ({
    key: id,
    snapshot: value,
  }));

  storage.saveRecovery.mockImplementation(() => undefined);

  storage.clearRecovery.mockImplementation(() => undefined);

  api.createGeneration.mockResolvedValue(job);
  api.fetchJob.mockResolvedValue(job);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();

  if (originalOnline) {
    Object.defineProperty(navigator, "onLine", originalOnline);
  } else {
    Reflect.deleteProperty(navigator, "onLine");
  }
});

describe("offline AI API safeguards", () => {
  it("does not submit a new job while offline", async () => {
    setOnline(false);

    render(<GenerationStudio recoveryScope="offline-test" />);

    await waitFor(() => expect(screen.getByText("اتصال اینترنت قطع است.")).toBeTruthy());

    expect(
      screen
        .getByRole("button", {
          name: "درخواست تولید پیش‌نویس",
        })
        .hasAttribute("disabled"),
    ).toBe(true);

    expect(api.createGeneration).not.toHaveBeenCalled();

    expect(api.fetchJob).not.toHaveBeenCalled();

    expect(api.updateJob).not.toHaveBeenCalled();
  });

  it("resumes checking a known job after reconnection", async () => {
    storage.loadRecovery.mockReturnValue({
      key: id,
      snapshot,
      jobId: id,
    });

    setOnline(false);

    render(<GenerationStudio recoveryScope="offline-test" />);

    await waitFor(() => expect(storage.loadRecovery).toHaveBeenCalled());

    expect(api.fetchJob).not.toHaveBeenCalled();

    setOnline(true);

    await waitFor(() => expect(api.fetchJob).toHaveBeenCalledTimes(1));
  });

  it("disables cancellation when disconnected", async () => {
    render(<GenerationStudio recoveryScope="offline-test" />);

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

    setOnline(false);

    await waitFor(() => {
      expect(
        screen
          .getByRole("button", {
            name: "لغو درخواست",
          })
          .hasAttribute("disabled"),
      ).toBe(true);
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "لغو درخواست",
      }),
    );

    expect(api.updateJob).not.toHaveBeenCalled();
  });
});
