import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePublicationActions } from "../../hooks/use-publication-actions";
import { getArticle } from "../client";
import {
  changePublication,
  deleteSavedArticle,
  validateSavedArticle,
  PublicationRequestError,
} from "../publication-client";
import { emptyArticleContent } from "../content";
import type { ArticleDetail } from "../schema";
import type {
  PublicationAction,
  PublicationState,
  PublicationValidation,
} from "../publication-schema";

const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
vi.mock("../client", () => ({ getArticle: vi.fn() }));
vi.mock("../publication-client", async (original) => ({
  ...(await original<typeof import("../publication-client")>()),
  changePublication: vi.fn(),
  deleteSavedArticle: vi.fn(),
  validateSavedArticle: vi.fn(),
}));
const ID = "11111111-1111-4111-8111-111111111111";
const REV = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const checked: PublicationValidation = { valid: true, errors: [], warnings: [] };
function article(patch: Record<string, unknown> = {}): ArticleDetail {
  return {
    id: ID,
    version: 7,
    status: "draft",
    working_revision_id: REV,
    published_revision_id: null,
    scheduled_revision_id: null,
    scheduled_at: null,
    published_at: null,
    first_published_at: null,
    schedule_error: null,
    draft: { id: REV, title: "مقاله", slug: "article", content: emptyArticleContent() },
    ...patch,
  } as ArticleDetail;
}
function state(patch: Partial<PublicationState> = {}): PublicationState {
  return {
    id: ID,
    version: 7,
    status: "draft",
    published_revision_id: null,
    scheduled_revision_id: null,
    scheduled_at: null,
    published_at: null,
    first_published_at: null,
    schedule_error: null,
    ...patch,
  };
}
type Action = PublicationAction | "delete";
function Harness({
  initial = article(),
  valid = checked,
  loading = false,
  locked = false,
  when = "",
  reason = "",
}: {
  initial?: ArticleDetail | null;
  valid?: PublicationValidation | null;
  loading?: boolean;
  locked?: boolean;
  when?: string;
  reason?: string;
}) {
  const [current, setArticle] = useState<ArticleDetail | null>(initial);
  const [validation, setValidation] = useState<PublicationValidation | null>(valid);
  const [blocked, setLocked] = useState(locked);
  const [error, setError] = useState("");
  const { busy, run } = usePublicationActions({
    id: ID,
    article: current,
    validation,
    loading,
    locked: blocked,
    scheduleLocal: when,
    reason,
    setArticle,
    setValidation,
    setLocked,
    setError,
  });
  return (
    <div>
      {(["publish", "schedule", "cancel", "unpublish", "archive", "delete"] as Action[]).map(
        (action) => (
          <button key={action} onClick={() => void run(action)}>
            {action}
          </button>
        ),
      )}
      <output data-testid="lock">{String(blocked)}</output>
      <output data-testid="busy">{String(busy)}</output>
      <output data-testid="error">{error}</output>
      <output data-testid="article">{current?.id ?? "NONE"}</output>
      <output data-testid="validation">{validation?.valid === true ? "VALID" : "NONE"}</output>
    </div>
  );
}
const click = (action: Action) => fireEvent.click(screen.getByRole("button", { name: action }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getArticle).mockResolvedValue(article());
  vi.mocked(validateSavedArticle).mockResolvedValue(checked);
  vi.mocked(changePublication).mockResolvedValue(state());
  vi.mocked(deleteSavedArticle).mockResolvedValue({ id: ID, version: 8, deleted: true });
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => vi.restoreAllMocks());

describe("B3 publication fail-closed behavioral matrix", () => {
  it.each([
    ["new server version", { version: 8 }],
    ["new working revision", { working_revision_id: OTHER }],
    ["status transition", { status: "published" }],
    ["different published revision", { published_revision_id: REV }],
    ["different schedule revision", { scheduled_revision_id: REV }],
    ["different schedule time", { scheduled_at: "2026-11-04T12:00:00Z" }],
    ["foreign article id", { id: OTHER }],
  ] as const)("blocks %s before any mutation", async (_name, delta) => {
    vi.mocked(getArticle).mockResolvedValueOnce(article(delta));
    render(<Harness />);
    click("publish");
    await waitFor(() => expect(screen.getByTestId("lock")).toHaveTextContent("true"));
    expect(changePublication).not.toHaveBeenCalled();
    expect(validateSavedArticle).not.toHaveBeenCalled();
    expect(screen.getByTestId("article")).toHaveTextContent("NONE");
  });

  it.each([
    ["missing article", null, checked, false, false],
    ["missing validation", article(), null, false, false],
    ["loading", article(), checked, true, false],
    ["already locked", article(), checked, false, true],
  ] as const)("does not mutate when %s", async (_name, initial, valid, loading, locked) => {
    render(<Harness initial={initial} valid={valid} loading={loading} locked={locked} />);
    click("publish");
    expect(getArticle).not.toHaveBeenCalled();
    expect(changePublication).not.toHaveBeenCalled();
  });

  it("rejects malformed server status before publication", async () => {
    vi.mocked(getArticle).mockResolvedValueOnce(article({ scheduled_at: "invalid-date" }));
    render(<Harness />);
    click("publish");
    await waitFor(() => expect(screen.getByTestId("lock")).toHaveTextContent("true"));
    expect(changePublication).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    "server validation valid=%s prevents unsafe publication if errors exist",
    async (valid) => {
      vi.mocked(validateSavedArticle).mockResolvedValueOnce({
        valid,
        errors: [{ code: "ARTICLE_NOT_READY", field: "content", message: "not ready" }],
        warnings: [],
      });
      render(<Harness />);
      click("publish");
      await waitFor(() =>
        expect(screen.getByTestId("error")).toHaveTextContent("آماده انتشار نمی‌داند"),
      );
      expect(changePublication).not.toHaveBeenCalled();
    },
  );

  it("user refusing confirmation sends no mutation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<Harness />);
    click("publish");
    await waitFor(() => expect(window.confirm).toHaveBeenCalledOnce());
    expect(changePublication).not.toHaveBeenCalled();
  });

  it.each(["", " ", "x".repeat(1001)])(
    "rejects invalid delete reason before network (%s)",
    async (reason) => {
      render(<Harness reason={reason} />);
      click("delete");
      await waitFor(() =>
        expect(screen.getByTestId("error")).toHaveTextContent(/دلیل حذف|قبل از حذف/),
      );
      expect(deleteSavedArticle).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["published", { status: "published" }],
    ["scheduled", { scheduled_revision_id: REV }],
  ] as const)("prevents deleting %s article", async (_label, patch) => {
    const a = article(patch);
    vi.mocked(getArticle).mockResolvedValueOnce(a);
    render(<Harness initial={a} reason="test removal" />);
    click("delete");
    await waitFor(() =>
      expect(screen.getByTestId("error")).toHaveTextContent(/دلیل حذف|قبل از حذف/),
    );
    expect(deleteSavedArticle).not.toHaveBeenCalled();
  });

  it("sends deletion with trimmed reason and observed server version", async () => {
    render(<Harness reason="  duplicate article  " />);
    click("delete");
    await waitFor(() =>
      expect(deleteSavedArticle).toHaveBeenCalledWith(ID, 7, "duplicate article"),
    );
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/blog/articles"));
  });

  it.each(["", "garbage", "2000-01-01T00:00", "2026-01-01T12:00"])(
    "rejects malformed or expired schedule time: %s",
    async (when) => {
      render(<Harness when={when} />);
      click("schedule");
      await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent("زمان انتشار"));
      expect(changePublication).not.toHaveBeenCalled();
    },
  );

  it("publishes only current persisted revision and exact server version", async () => {
    vi.mocked(changePublication).mockResolvedValueOnce(state({ version: 8 }));
    // Confirmed read is stale: request must fail closed rather than claiming success.
    vi.mocked(getArticle).mockResolvedValueOnce(article()).mockResolvedValueOnce(article());
    render(<Harness />);
    click("publish");
    await waitFor(() =>
      expect(changePublication).toHaveBeenCalledWith(ID, "publish", {
        version: 7,
        revision_id: REV,
      }),
    );
    await waitFor(() => expect(screen.getByTestId("lock")).toHaveTextContent("true"));
  });

  it.each(["cancel", "unpublish", "archive"] as const)(
    "%s sends version without stale revision",
    async (action) => {
      vi.mocked(changePublication).mockResolvedValueOnce(state({ version: 8 }));
      render(<Harness />);
      click(action);
      await waitFor(() =>
        expect(changePublication).toHaveBeenCalledWith(ID, action, { version: 7 }),
      );
    },
  );

  it("schedules the saved revision using an offset-aware UTC timestamp", async () => {
    const future = new Date(Date.now() + 20 * 60_000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const when = `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}T${pad(future.getHours())}:${pad(future.getMinutes())}`;
    vi.mocked(changePublication).mockResolvedValueOnce(state({ version: 8 }));
    render(<Harness when={when} />);
    click("schedule");
    await waitFor(() =>
      expect(changePublication).toHaveBeenCalledWith(ID, "schedule", {
        version: 7,
        revision_id: REV,
        scheduled_at: new Date(when).toISOString(),
      }),
    );
  });

  it.each([
    [409, "VERSION_CONFLICT"],
    [429, "RATE_LIMIT"],
    [503, "SERVICE_UNAVAILABLE"],
    [null, "NETWORK_ERROR"],
  ] as const)("%s %s blocks automatic retry after a possible mutation", async (status, code) => {
    vi.mocked(changePublication).mockRejectedValueOnce(new PublicationRequestError(status, code));
    render(<Harness />);
    click("publish");
    await waitFor(() => expect(screen.getByTestId("lock")).toHaveTextContent("true"));
    click("publish");
    expect(changePublication).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["unexpected id", { id: OTHER }],
    ["unexpected version", { version: 8 }],
    ["unexpected status", { status: "published" }],
    ["unexpected schedule", { scheduled_revision_id: REV }],
  ] as const)("rejects unconfirmed mutation response: %s", async (_name, delta) => {
    vi.mocked(changePublication).mockResolvedValueOnce(state(delta as Partial<PublicationState>));
    render(<Harness />);
    click("publish");
    await waitFor(() => expect(screen.getByTestId("lock")).toHaveTextContent("true"));
    expect(screen.getByTestId("article")).toHaveTextContent("NONE");
  });

  it("single-flights 200 rapid clicks during an unresolved server read", async () => {
    let release: ((a: ArticleDetail) => void) | undefined;
    vi.mocked(getArticle).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    render(<Harness />);
    for (let i = 0; i < 200; i++) click("publish");
    expect(getArticle).toHaveBeenCalledTimes(1);
    expect(changePublication).not.toHaveBeenCalled();
    await act(async () => {
      release?.(article({ version: 9 }));
    });
    expect(screen.getByTestId("lock")).toHaveTextContent("true");
    expect(changePublication).not.toHaveBeenCalled();
  });

  it("a failed post-mutation reread cannot be treated as successful publication", async () => {
    vi.mocked(getArticle)
      .mockResolvedValueOnce(article())
      .mockRejectedValueOnce(new TypeError("offline"));
    render(<Harness />);
    click("publish");
    await waitFor(() => expect(screen.getByTestId("lock")).toHaveTextContent("true"));
    expect(changePublication).toHaveBeenCalledOnce();
  });
});
