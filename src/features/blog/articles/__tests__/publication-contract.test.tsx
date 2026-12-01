import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { detailSchema } from "../schema";
import { publicationStateSchema } from "../publication-schema";
import { PublicationStatus } from "../publication-status";

const id = "11111111-1111-4111-8111-111111111111";
const revision = "22222222-2222-4222-8222-222222222222";
const at = "2026-11-03T12:00:00Z";

function sample() {
  return {
    id,
    status: "draft" as const,
    version: 3,
    working_revision_id: revision,
    published_revision_id: null,
    scheduled_revision_id: null,
    scheduled_at: null,
    schedule_error: null,
    first_published_at: null,
    published_at: null,

    draft: {
      id: revision,
      title: "A test draft",
      slug: "test-draft",

      content: {
        schema_version: 1,
        blocks: [],
      },

      excerpt: "",
      cover_media_id: null,
      author_id: null,
      category_id: null,
      seo_title: "",
      seo_description: "",
    },
  };
}

describe("article detail and publication state compatibility", () => {
  it("retains first_published_at", () => {
    const parsed = detailSchema.parse(sample());

    expect(parsed).toHaveProperty("first_published_at", null);

    expect(publicationStateSchema.safeParse(parsed).success).toBe(true);
  });

  it("retains existing publication date", () => {
    const parsed = detailSchema.parse({
      ...sample(),
      first_published_at: at,
    });

    expect(parsed.first_published_at).toBe(at);

    expect(publicationStateSchema.safeParse(parsed).success).toBe(true);
  });

  it("rejects missing first_published_at", () => {
    const { first_published_at: _discarded, ...missing } = sample();

    expect(detailSchema.safeParse(missing).success).toBe(false);
  });

  it("shows the failed schedule", () => {
    const parsed = detailSchema.parse({
      ...sample(),

      scheduled_revision_id: revision,
      scheduled_at: at,

      schedule_error: {
        code: "WORKER_STOPPED",
        message: "Sweep failed",
        at,
      },
    });

    render(<PublicationStatus article={parsed} />);

    expect(screen.getByRole("alert")).toHaveTextContent("WORKER_STOPPED");

    expect(screen.getByRole("alert")).toHaveTextContent("Sweep failed");
  });
});
