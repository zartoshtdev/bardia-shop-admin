import { z } from "zod";

const uuid = z.uuid();
const text = (min: number, max: number) =>
  z
    .string()
    .min(min)
    .max(max)
    .refine((s) => !s.includes("\u0000"), "NUL is not allowed");
const optionalText = (max: number) => text(1, max).optional();

export const inlineSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("text"), text: text(1, 6000) }),
  z.strictObject({ type: z.literal("product_link"), product_id: uuid, text: text(1, 500) }),
]);

const heading = z.strictObject({
  id: uuid,
  type: z.literal("heading"),
  level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  text: text(1, 300),
});
const paragraph = z.strictObject({
  id: uuid,
  type: z.literal("paragraph"),
  children: z.array(inlineSchema).min(1).max(100),
});
const bullet = z.strictObject({
  id: uuid,
  type: z.literal("bullet_list"),
  items: z.array(text(1, 2000)).min(1).max(50),
});
const numbered = z.strictObject({
  id: uuid,
  type: z.literal("numbered_list"),
  items: z.array(text(1, 2000)).min(1).max(50),
});
const quote = z.strictObject({
  id: uuid,
  type: z.literal("quote"),
  text: text(1, 6000),
  attribution: optionalText(300),
});
const table = z
  .strictObject({
    id: uuid,
    type: z.literal("table"),
    headers: z.array(text(1, 200)).min(1).max(10),
    rows: z
      .array(z.array(text(1, 1000)).min(1).max(10))
      .min(1)
      .max(50),
  })
  .superRefine((data, ctx) => {
    data.rows.forEach((row, index) => {
      if (row.length !== data.headers.length) {
        ctx.addIssue({ code: "custom", path: ["rows", index], message: "Column count mismatch" });
      }
    });
  });
const image = z.strictObject({
  id: uuid,
  type: z.literal("image"),
  media_id: uuid,
  alt: text(1, 500),
  caption: optionalText(1000),
});
const productCard = z.strictObject({
  id: uuid,
  type: z.literal("product_card"),
  product_id: uuid,
});
const relatedProducts = z.strictObject({
  id: uuid,
  type: z.literal("related_products"),
  product_ids: z
    .array(uuid)
    .min(1)
    .max(12)
    .refine((ids) => new Set(ids).size === ids.length, "Products must be unique"),
});

export const blockSchema = z.discriminatedUnion("type", [
  heading,
  paragraph,
  bullet,
  numbered,
  quote,
  table,
  image,
  productCard,
  relatedProducts,
]);

export const articleContentSchema = z
  .strictObject({
    schema_version: z.literal(1),
    blocks: z.array(blockSchema).max(200),
  })
  .superRefine((document, ctx) => {
    const blocks = new Set<string>();
    const products = new Set<string>();
    const images = new Set<string>();

    document.blocks.forEach((block, index) => {
      if (blocks.has(block.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["blocks", index, "id"],
          message: "Duplicate block ID",
        });
      }
      blocks.add(block.id);

      switch (block.type) {
        case "paragraph":
          block.children.forEach((child) => {
            if (child.type === "product_link") products.add(child.product_id);
          });
          break;
        case "product_card":
          products.add(block.product_id);
          break;
        case "related_products":
          block.product_ids.forEach((id) => products.add(id));
          break;
        case "image":
          images.add(block.media_id);
          break;
        default:
          break;
      }
    });

    if (products.size > 50) {
      ctx.addIssue({ code: "custom", path: ["blocks"], message: "Maximum 50 products" });
    }
    if (images.size > 50) {
      ctx.addIssue({ code: "custom", path: ["blocks"], message: "Maximum 50 images" });
    }
    if (new TextEncoder().encode(JSON.stringify(document)).length > 256 * 1024) {
      ctx.addIssue({ code: "custom", message: "Content exceeds 256 KiB" });
    }
  });

export type ArticleInline = z.infer<typeof inlineSchema>;
export type ArticleBlock = z.infer<typeof blockSchema>;
export type ArticleContent = z.infer<typeof articleContentSchema>;
export type ArticleBlockType = ArticleBlock["type"];

export function emptyArticleContent(): ArticleContent {
  return { schema_version: 1, blocks: [] };
}

// Incomplete draft blocks are allowed in editor state, but not when saving.
export function newArticleBlock(type: ArticleBlockType): ArticleBlock {
  const id = crypto.randomUUID();

  switch (type) {
    case "heading":
      return { id, type, level: 2, text: "" };
    case "paragraph":
      return { id, type, children: [{ type: "text", text: "" }] };
    case "bullet_list":
      return { id, type, items: [""] };
    case "numbered_list":
      return { id, type, items: [""] };
    case "quote":
      return { id, type, text: "" };
    case "table":
      return { id, type, headers: [""], rows: [[""]] };
    case "image":
      return { id, type, media_id: "", alt: "" };
    case "product_card":
      return { id, type, product_id: "" };
    case "related_products":
      return { id, type, product_ids: [] };
    default: {
      const neverType: never = type;
      throw new Error(`Unknown block: ${String(neverType)}`);
    }
  }
}

export function duplicateArticleBlock(block: ArticleBlock): ArticleBlock {
  return { ...structuredClone(block), id: crypto.randomUUID() };
}

export function moveArticleBlock(
  blocks: readonly ArticleBlock[],
  from: number,
  to: number,
): ArticleBlock[] {
  const result = [...blocks];

  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to < 0 ||
    from >= result.length ||
    to >= result.length
  )
    return result;

  const item = result.splice(from, 1)[0];
  if (item) result.splice(to, 0, item);

  return result;
}
