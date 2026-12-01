import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib/api/api-error";

import { GenerationStudio } from "./generation-studio";

import { EventsPanel } from "./events-panel";

import {
  createGeneration,
  fetchJob,
  fetchJobs,
  fetchEvents,
  retryDelivery,
  updateJob,
} from "./client";

import { beginRecovery, loadRecovery, saveRecovery } from "./recovery";

import type { GenerationInput, JobDetail, JobPage, DeliveryPage } from "./contracts";

vi.mock("./client", () => ({
  createGeneration: vi.fn(),
  fetchJob: vi.fn(),
  fetchJobs: vi.fn(),
  fetchEvents: vi.fn(),
  retryDelivery: vi.fn(),
  updateJob: vi.fn(),

  safeJobError: (_cause: unknown) => "درخواست ناموفق بود",
}));

vi.mock("./generation-form", () => ({
  GenerationForm: ({
    disabled,
    onSubmit,
  }: {
    disabled: boolean;
    onSubmit: (input: GenerationInput) => unknown;
  }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() =>
        void onSubmit({
          topic: "پوست",
          goal: "educational",
          tone: "friendly",
          length: "medium",

          author_id: "11111111-1111-4111-8111-111111111111",

          category_id: "22222222-2222-4222-8222-222222222222",

          keywords: [],
          selected_products: [],
        })
      }
    >
      B2_GENERATE
    </button>
  ),
}));

const id = "11111111-1111-4111-8111-111111111111";

const scope = "0123456789abcdef01234567";

const at = "2026-11-03T10:00:00Z";

const input: GenerationInput = {
  topic: "پوست",
  goal: "educational",
  tone: "friendly",
  length: "medium",
  author_id: id,

  category_id: "22222222-2222-4222-8222-222222222222",

  keywords: [],
  selected_products: [],
};

const queued: JobDetail = {
  id,
  status: "queued",
  attempts: 0,
  article_id: null,
  error_code: null,
  source: "ai",
  provider: "cloudflare",
  model: "test",
  created_at: at,
  updated_at: at,
  available_at: at,

  status_url: `/api/admin/article-generation-jobs/${id}`,

  input: {},
};

const emptyJobs: JobPage = {
  items: [],
  total: 0,
  page: 1,
  pages: 0,
  limit: 20,
};

const emptyEvents: DeliveryPage = {
  items: [],
  total: 0,
  page: 1,
  pages: 0,
  limit: 20,
};

beforeEach(() => {
  vi.resetAllMocks();

  window.sessionStorage.clear();

  vi.stubGlobal("crypto", {
    randomUUID: () => id,
  });

  vi.mocked(fetchJobs).mockResolvedValue(emptyJobs);

  vi.mocked(fetchEvents).mockResolvedValue(emptyEvents);

  vi.mocked(fetchJob).mockResolvedValue(queued);
});

afterEach(() => {
  vi.unstubAllGlobals();

  window.sessionStorage.clear();
});

describe("B2 AI generation UI behavior", () => {
  it("enables the form without loading history", async () => {
    render(<GenerationStudio recoveryScope={scope} />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "B2_GENERATE",
        }),
      ).toBeEnabled();
    });

    expect(fetchJobs).not.toHaveBeenCalled();
  });

  it("replays uncertain creation with identical key and body", async () => {
    vi.mocked(createGeneration)
      .mockRejectedValueOnce(
        new ApiError({
          status: null,
          code: "NETWORK_ERROR",
        }),
      )
      .mockResolvedValueOnce(queued);

    render(<GenerationStudio recoveryScope={scope} />);

    const start = screen.getByRole("button", {
      name: "B2_GENERATE",
    });

    await waitFor(() => expect(start).toBeEnabled());

    fireEvent.click(start);

    await screen.findByRole("button", {
      name: "بازیابی همان درخواست",
    });

    expect(start).toBeDisabled();

    expect(loadRecovery(scope)?.jobId).toBeNull();

    const first = vi.mocked(createGeneration).mock.calls[0];

    fireEvent.click(
      screen.getByRole("button", {
        name: "بازیابی همان درخواست",
      }),
    );

    await waitFor(() => {
      expect(createGeneration).toHaveBeenCalledTimes(2);
    });

    expect(vi.mocked(createGeneration).mock.calls[1]).toEqual(first);

    await waitFor(() => {
      expect(loadRecovery(scope)?.jobId).toBe(id);
    });
  });

  it("cancels a queued job without publishing", async () => {
    vi.mocked(createGeneration).mockResolvedValueOnce(queued);

    vi.mocked(updateJob).mockResolvedValueOnce({
      ...queued,
      status: "cancelled",
    });

    render(<GenerationStudio recoveryScope={scope} />);

    const start = screen.getByRole("button", {
      name: "B2_GENERATE",
    });

    await waitFor(() => expect(start).toBeEnabled());

    fireEvent.click(start);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "لغو درخواست",
      }),
    );

    await waitFor(() => {
      expect(updateJob).toHaveBeenCalledWith(id, "cancel");
    });

    expect(createGeneration).toHaveBeenCalledTimes(1);
  });

  it("keeps generation form available after a failed third attempt", async () => {
    saveRecovery(scope, {
      ...beginRecovery(input),
      jobId: id,
    });

    vi.mocked(fetchJob).mockResolvedValueOnce({
      ...queued,
      status: "failed",
      attempts: 3,
    });

    render(<GenerationStudio recoveryScope={scope} />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "B2_GENERATE",
        }),
      ).toBeEnabled();
    });

    expect(screen.getByText("سقف روزانه: ۵ تلاش")).toBeInTheDocument();

    expect(screen.queryByText("وضعیت کار: ناموفق")).not.toBeInTheDocument();
  });
});

describe("B2 event delivery UI behavior", () => {
  it("retries failed deliveries and reloads status", async () => {
    vi.mocked(fetchEvents).mockResolvedValue({
      items: [
        {
          id,
          article_id: id,
          kind: "article.published",
          state: "failed",
          attempts: 2,
          error_code: "UNAVAILABLE",
          available_at: at,
          created_at: at,
          delivered_at: null,
        },
      ],
      total: 1,
      page: 1,
      pages: 1,
      limit: 20,
    });

    vi.mocked(retryDelivery).mockResolvedValue({
      id,
      state: "pending",
    });

    render(<EventsPanel />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "تلاش دوباره برای تحویل",
      }),
    );

    await waitFor(() => {
      expect(retryDelivery).toHaveBeenCalledOnce();
    });

    expect(retryDelivery).toHaveBeenCalledWith(id);

    await waitFor(() => {
      expect(fetchEvents).toHaveBeenCalledTimes(2);
    });
  });

  it("does not retry delivered events", async () => {
    vi.mocked(fetchEvents).mockResolvedValue({
      items: [
        {
          id,
          article_id: id,
          kind: "article.published",
          state: "delivered",
          attempts: 1,
          error_code: null,
          available_at: at,
          created_at: at,
          delivered_at: at,
        },
      ],
      total: 1,
      page: 1,
      pages: 1,
      limit: 20,
    });

    render(<EventsPanel />);

    await screen.findByText("تحویل‌شده");

    expect(
      screen.queryByRole("button", {
        name: "تلاش دوباره برای تحویل",
      }),
    ).not.toBeInTheDocument();

    expect(retryDelivery).not.toHaveBeenCalled();
  });
});
