import { afterEach, describe, expect, it, vi } from "vitest";

import { act, cleanup, render, renderHook, screen } from "@testing-library/react";

import { useLastGeneratedDraft } from "./use-last-generated-draft";
import { GenerationActivityPanel } from "./generation-activity-panel";

const FIRST = "11111111-1111-4111-8111-111111111111";
const SECOND = "22222222-2222-4222-8222-222222222222";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
});

describe("latest generated draft", () => {
  it("survives remount and is replaced by the newest draft", () => {
    const scope = "latest-draft-reload-test";

    const first = renderHook(() => useLastGeneratedDraft(scope));

    act(() => {
      first.result.current.rememberDraft(FIRST);
    });

    expect(first.result.current.draftId).toBe(FIRST);

    first.unmount();

    const reloaded = renderHook(() => useLastGeneratedDraft(scope));

    expect(reloaded.result.current.draftId).toBe(FIRST);

    act(() => {
      reloaded.result.current.rememberDraft(SECOND);
    });

    expect(reloaded.result.current.draftId).toBe(SECOND);

    reloaded.unmount();

    const lastVisit = renderHook(() => useLastGeneratedDraft(scope));

    expect(lastVisit.result.current.draftId).toBe(SECOND);
  });

  it("expires the latest draft after five minutes", () => {
    vi.useFakeTimers();

    vi.setSystemTime(new Date("2026-11-05T12:00:00.000Z"));

    const hook = renderHook(() => useLastGeneratedDraft("five-minute-expiry-test"));

    act(() => {
      hook.result.current.rememberDraft(FIRST);
    });

    expect(hook.result.current.draftId).toBe(FIRST);

    act(() => {
      vi.advanceTimersByTime(300_100);
    });

    expect(hook.result.current.draftId).toBeNull();
  });

  it("shows bold success feedback inside the AI rectangle", () => {
    render(
      <GenerationActivityPanel
        active={false}
        quotaExhausted={false}
        availableAt={null}
        canCancel={false}
        cancelling={false}
        onCancel={() => undefined}
        notice={{
          tone: "ok",
          text: "پیش‌نویس با موفقیت ایجاد شد.",
        }}
      />,
    );

    const panel = screen.getByRole("region", {
      name: "فضای تولید هوش مصنوعی",
    });

    const alert = screen.getByRole("alert");

    expect(panel.contains(alert)).toBe(true);

    expect(alert.textContent).toContain("پیش‌نویس با موفقیت ایجاد شد.");

    expect(alert.querySelector("strong")).not.toBeNull();
  });
});
