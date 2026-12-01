import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { GenerationActivityPanel } from "./generation-activity-panel";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const props = {
  active: false,
  quotaExhausted: false,
  availableAt: null,
  canCancel: false,
  cancelling: false,
  onCancel: vi.fn(),
};

describe("AI activity panel", () => {
  it("stays idle and hides cancellation", () => {
    render(<GenerationActivityPanel {...props} />);

    expect(
      screen
        .getByRole("region", {
          name: "فضای تولید هوش مصنوعی",
        })
        .getAttribute("data-ai-active"),
    ).toBe("false");

    expect(
      screen.queryByRole("button", {
        name: "لغو درخواست",
      }),
    ).toBeNull();
  });

  it("activates only the cancel action while working", () => {
    const onCancel = vi.fn();

    render(<GenerationActivityPanel {...props} active canCancel onCancel={onCancel} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "لغو درخواست",
      }),
    );

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("shows quota countdown and disables animation", () => {
    const availableAt = new Date(Date.now() + 60_000).toISOString();

    render(
      <GenerationActivityPanel
        {...props}
        active
        quotaExhausted
        availableAt={availableAt}
        canCancel
      />,
    );

    expect(screen.getByText(/سقف روزانه تولید مقاله به پایان/)).toBeTruthy();

    expect(screen.getByRole("timer").textContent).toMatch(/^(?:00:00:59|00:01:00)$/);

    expect(
      screen
        .getByRole("region", {
          name: "فضای تولید هوش مصنوعی",
        })
        .getAttribute("data-ai-active"),
    ).toBe("false");

    expect(
      screen.getByRole("button", {
        name: "لغو درخواست",
      }),
    ).toBeTruthy();
  });
});
