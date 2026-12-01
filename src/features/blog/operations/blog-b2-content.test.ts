import { describe, expect, it, vi } from "vitest";

import {
  articleContentSchema,
  duplicateArticleBlock,
  emptyArticleContent,
  moveArticleBlock,
  newArticleBlock,
} from "../articles/content";

import {
  publicationStateSchema,
  publicationPublishBody,
  publicationScheduleBody,
  publicationDeleteBody,
  publicationValidationSchema,
} from "../articles/publication-schema";

import { actionError, uncertain, confirmAction } from "../articles/publication-messages";

import { PublicationRequestError } from "../articles/publication-client";

import {
  revisionQuerySchema,
  restoreBodySchema,
  restoreResponseSchema,
} from "../articles/revision-schema";

import type { ArticleDetail } from "../articles/schema";

const u = (n: number) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`;

const at = "2026-11-03T10:00:00Z";

const nine = [
  {
    id: u(1),
    type: "heading",
    level: 2,
    text: "عنوان",
  },
  {
    id: u(2),
    type: "paragraph",
    children: [
      { type: "text", text: "متن" },
      {
        type: "product_link",
        product_id: u(80),
        text: "محصول",
      },
    ],
  },
  {
    id: u(3),
    type: "bullet_list",
    items: ["اول"],
  },
  {
    id: u(4),
    type: "numbered_list",
    items: ["اول"],
  },
  {
    id: u(5),
    type: "quote",
    text: "نقل قول",
  },
  {
    id: u(6),
    type: "table",
    headers: ["الف", "ب"],
    rows: [["۱", "۲"]],
  },
  {
    id: u(7),
    type: "image",
    media_id: u(81),
    alt: "عکس",
  },
  {
    id: u(8),
    type: "product_card",
    product_id: u(80),
  },
  {
    id: u(9),
    type: "related_products",
    product_ids: [u(80), u(82)],
  },
];

const doc = () => ({
  schema_version: 1,
  blocks: structuredClone(nine),
});

const state = {
  id: u(1),
  status: "draft",
  version: 1,
  published_revision_id: null,
  scheduled_revision_id: null,
  scheduled_at: null,
  schedule_error: null,
  first_published_at: null,
  published_at: null,
};

describe("B2 article content behavior", () => {
  it("accepts all nine block types together", () => {
    expect(articleContentSchema.parse(doc()).blocks).toHaveLength(9);
  });

  it("keeps a new document empty and valid", () => {
    expect(articleContentSchema.safeParse(emptyArticleContent()).success).toBe(true);
  });

  it("rejects incomplete editor blocks during saving", () => {
    vi.stubGlobal("crypto", {
      randomUUID: () => u(50),
    });

    try {
      for (const type of [
        "heading",
        "paragraph",
        "bullet_list",
        "numbered_list",
        "quote",
        "table",
        "image",
        "product_card",
        "related_products",
      ] as const) {
        const block = newArticleBlock(type);

        expect(
          articleContentSchema.safeParse({
            schema_version: 1,
            blocks: [block],
          }).success,
        ).toBe(false);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("rejects duplicate block identifiers", () => {
    const value = doc();

    value.blocks[1].id = value.blocks[0].id;

    expect(articleContentSchema.safeParse(value).success).toBe(false);
  });

  it("rejects invalid table column counts", () => {
    const value = doc();

    (
      value.blocks[5] as {
        rows: string[][];
      }
    ).rows = [["یک"]];

    expect(articleContentSchema.safeParse(value).success).toBe(false);
  });

  it("rejects duplicate related products", () => {
    const value = doc();

    (
      value.blocks[8] as {
        product_ids: string[];
      }
    ).product_ids = [u(80), u(80)];

    expect(articleContentSchema.safeParse(value).success).toBe(false);
  });

  it("rejects invalid media identifiers", () => {
    const value = doc();

    (
      value.blocks[6] as {
        media_id: string;
      }
    ).media_id = "not-uuid";

    expect(articleContentSchema.safeParse(value).success).toBe(false);
  });

  it("rejects unknown fields and schema versions", () => {
    expect(
      articleContentSchema.safeParse({
        ...doc(),
        unexpected: true,
      }).success,
    ).toBe(false);

    expect(
      articleContentSchema.safeParse({
        ...doc(),
        schema_version: 2,
      }).success,
    ).toBe(false);
  });

  it("enforces the 256 KiB document limit", () => {
    const blocks = Array.from({ length: 200 }, (_, i) => ({
      id: u(i + 100),
      type: "paragraph",
      children: [
        {
          type: "text",
          text: "a".repeat(1800),
        },
      ],
    }));

    expect(
      articleContentSchema.safeParse({
        schema_version: 1,
        blocks,
      }).success,
    ).toBe(false);
  });

  it("duplicates blocks with a new identity", () => {
    const source = articleContentSchema.parse(doc()).blocks[0];

    vi.stubGlobal("crypto", {
      randomUUID: () => u(90),
    });

    let clone: typeof source;

    try {
      clone = duplicateArticleBlock(source);
    } finally {
      vi.unstubAllGlobals();
    }

    expect(clone.id).toBe(u(90));
    expect(source.id).toBe(u(1));

    expect({
      ...clone,
      id: source.id,
    }).toEqual(source);
  });

  it("reorders blocks without mutating originals", () => {
    const blocks = articleContentSchema.parse(doc()).blocks;

    const result = moveArticleBlock(blocks, 0, 2);

    expect(result[2].id).toBe(u(1));
    expect(blocks[0].id).toBe(u(1));

    expect(moveArticleBlock(blocks, -1, 99)).toEqual(blocks);
  });
});

describe("B2 publication and revision guards", () => {
  it("requires complete publication state", () => {
    expect(publicationStateSchema.safeParse(state).success).toBe(true);

    const { scheduled_at: _removed, ...missing } = state;

    expect(publicationStateSchema.safeParse(missing).success).toBe(false);
  });

  it("checks exact revision and version on publish", () => {
    expect(
      publicationPublishBody.safeParse({
        version: 1,
        revision_id: u(2),
      }).success,
    ).toBe(true);

    expect(
      publicationPublishBody.safeParse({
        version: 0,
        revision_id: u(2),
      }).success,
    ).toBe(false);

    expect(
      publicationPublishBody.safeParse({
        version: 1,
      }).success,
    ).toBe(false);
  });

  it("requires a timezone-aware schedule timestamp", () => {
    expect(
      publicationScheduleBody.safeParse({
        version: 1,
        revision_id: u(2),
        scheduled_at: at,
      }).success,
    ).toBe(true);

    expect(
      publicationScheduleBody.safeParse({
        version: 1,
        revision_id: u(2),
        scheduled_at: "2026-11-03 10:00",
      }).success,
    ).toBe(false);
  });

  it("requires valid reasons for article deletion", () => {
    expect(
      publicationDeleteBody.safeParse({
        version: 1,
        reason: "علت معتبر",
      }).success,
    ).toBe(true);

    expect(
      publicationDeleteBody.safeParse({
        version: 1,
        reason: " ",
      }).success,
    ).toBe(false);

    expect(
      publicationDeleteBody.safeParse({
        version: 1,
        reason: "x".repeat(1001),
      }).success,
    ).toBe(false);
  });

  it("requires validation errors and warnings arrays", () => {
    expect(
      publicationValidationSchema.safeParse({
        valid: true,
        errors: [],
        warnings: [],
      }).success,
    ).toBe(true);

    expect(
      publicationValidationSchema.safeParse({
        valid: true,
        errors: [],
      }).success,
    ).toBe(false);
  });

  it("distinguishes conflicts from uncertain failures", () => {
    expect(actionError(new PublicationRequestError(409, "VERSION_CONFLICT"))).toContain("تعارض");

    expect(uncertain(new PublicationRequestError(503, "SERVICE_UNAVAILABLE"))).toBe(true);

    expect(uncertain(new PublicationRequestError(409, "VERSION_CONFLICT"))).toBe(false);
  });

  it("requires confirmation before deletion", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);

    try {
      const allowed = confirmAction("delete", {
        ...state,
        working_revision_id: u(2),
      } as ArticleDetail);

      expect(allowed).toBe(false);

      expect(confirm).toHaveBeenCalledOnce();

      expect(String(confirm.mock.calls[0][0])).toContain("حذف");
    } finally {
      confirm.mockRestore();
    }
  });

  it("validates revision restore concurrency", () => {
    expect(
      restoreBodySchema.safeParse({
        version: 1,
      }).success,
    ).toBe(true);

    expect(
      restoreBodySchema.safeParse({
        version: 0,
      }).success,
    ).toBe(false);

    expect(
      restoreResponseSchema.safeParse({
        id: u(1),
        version: 2,
        working_revision_id: u(2),
      }).success,
    ).toBe(true);

    expect(
      restoreResponseSchema.safeParse({
        id: u(1),
        version: 2,
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported revision filters", () => {
    expect(
      revisionQuerySchema.safeParse({
        page: "1",
        limit: "20",
        sort: "newest",
      }).success,
    ).toBe(true);

    expect(
      revisionQuerySchema.safeParse({
        status: "published",
      }).success,
    ).toBe(false);

    expect(
      revisionQuerySchema.safeParse({
        limit: "30",
      }).success,
    ).toBe(false);
  });
});
