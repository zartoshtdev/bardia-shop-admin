"use client";

import { useState, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { BlogImagePicker, BlogProductPicker, BlogProductLabel } from "./content-pickers";
import {
  articleContentSchema,
  duplicateArticleBlock,
  moveArticleBlock,
  newArticleBlock,
  type ArticleBlock,
  type ArticleBlockType,
  type ArticleContent,
  type ArticleInline,
} from "./content";

type Props = {
  value: ArticleContent;
  onChange(value: ArticleContent): void;
  disabled?: boolean;
};

type BlockProps = {
  block: ArticleBlock;
  disabled: boolean;
  onChange(block: ArticleBlock): void;
  onAddCard?: (id: string) => void;
};

const field =
  "min-h-12 min-w-0 w-full max-w-full rounded-xl border border-border bg-canvas px-4 py-3 text-base leading-7 text-ink sm:text-sm";
const action =
  "inline-flex min-h-11 min-w-0 items-center justify-center rounded-xl border border-border bg-white px-4 py-2 text-center text-sm font-semibold leading-6 transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40";

const names: Record<ArticleBlockType, string> = {
  heading: "تیتر",
  paragraph: "پاراگراف",
  bullet_list: "فهرست نشانه‌دار",
  numbered_list: "فهرست شماره‌دار",
  quote: "نقل قول",
  table: "جدول",
  image: "تصویر",
  product_card: "کارت محصول",
  related_products: "محصولات مرتبط",
};

const kinds: ArticleBlockType[] = ["heading", "paragraph", "table", "product_card"];

function ParagraphProductAdder({
  disabled,
  onSelect,
}: {
  disabled: boolean;
  onSelect(id: string): void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen(true)}
          className="rounded-xl border border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-canvas disabled:opacity-50"
        >
          + افزودن کارت محصول
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-brand/40 bg-surface p-3">
          <BlogProductPicker
            value=""
            disabled={disabled}
            onChange={(id) => {
              if (!id) return;

              onSelect(id);
              setOpen(false);
            }}
          />

          <button type="button" className={action} onClick={() => setOpen(false)}>
            بستن انتخابگر
          </button>
        </div>
      )}
    </div>
  );
}
function BlockFields({ block, disabled, onChange, onAddCard }: BlockProps) {
  switch (block.type) {
    case "heading":
      return (
        <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[110px_minmax(0,1fr)] [&>*]:min-w-0">
          <select
            aria-label="سطح تیتر"
            className={field}
            disabled={disabled}
            value={block.level}
            onChange={(e) => onChange({ ...block, level: Number(e.target.value) as 2 | 3 | 4 })}
          >
            {[2, 3, 4].map((n) => (
              <option key={n} value={n}>
                H{n}
              </option>
            ))}
          </select>
          <input
            aria-label="متن تیتر"
            className={field}
            disabled={disabled}
            maxLength={300}
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
          />
        </div>
      );

    case "paragraph": {
      const paragraph = block;

      return (
        <div className="space-y-3">
          {paragraph.children.map((item, index) =>
            item.type === "text" ? (
              <textarea
                key={index}
                aria-label="متن پاراگراف"
                placeholder="متن پاراگراف را بنویسید..."
                className={`${field} min-h-32 resize-y leading-8`}
                disabled={disabled}
                rows={4}
                maxLength={6000}
                value={item.text}
                onChange={(event) =>
                  onChange({
                    ...paragraph,
                    children: paragraph.children.map((child, i) =>
                      i === index ? { ...item, text: event.target.value } : child,
                    ),
                  })
                }
              />
            ) : (
              <div
                key={index}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-canvas p-3"
              >
                <BlogProductLabel id={item.product_id} />

                <button
                  type="button"
                  className="text-xs font-semibold text-red-700 hover:underline"
                  disabled={disabled}
                  onClick={() => {
                    const children = paragraph.children.filter((_, i) => i !== index);

                    onChange({
                      ...paragraph,
                      children: children.length ? children : [{ type: "text", text: "" }],
                    });
                  }}
                >
                  حذف
                </button>
              </div>
            ),
          )}

          <ParagraphProductAdder
            disabled={disabled}
            onSelect={(productId) => {
              if (!productId) return;

              onAddCard?.(productId);
            }}
          />
        </div>
      );
    }
    case "bullet_list":
    case "numbered_list":
      return (
        <div className="space-y-2">
          {block.items.map((item, index) => (
            <div
              key={index}
              className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center [&>button]:w-full sm:[&>button]:w-auto"
            >
              <input
                aria-label={`مورد ${index + 1}`}
                className={field}
                disabled={disabled}
                maxLength={2000}
                value={item}
                onChange={(e) =>
                  onChange({
                    ...block,
                    items: block.items.map((v, i) => (i === index ? e.target.value : v)),
                  })
                }
              />
              <button
                type="button"
                className={action}
                disabled={disabled || block.items.length <= 1}
                onClick={() =>
                  onChange({
                    ...block,
                    items: block.items.filter((_, i) => i !== index),
                  })
                }
              >
                حذف
              </button>
            </div>
          ))}

          <button
            type="button"
            className={action}
            disabled={disabled || block.items.length >= 50}
            onClick={() => onChange({ ...block, items: [...block.items, ""] })}
          >
            افزودن مورد
          </button>
        </div>
      );

    case "quote":
      return (
        <div className="space-y-2">
          <textarea
            aria-label="متن نقل قول"
            className={field}
            rows={3}
            maxLength={6000}
            disabled={disabled}
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
          />

          <input
            aria-label="گوینده (اختیاری)"
            className={field}
            maxLength={300}
            disabled={disabled}
            value={block.attribution ?? ""}
            onChange={(e) =>
              onChange({
                ...block,
                attribution: e.target.value || undefined,
              })
            }
          />
        </div>
      );

    case "table":
      return (
        <div className="w-full min-w-0 max-w-full space-y-3 overflow-x-auto overscroll-x-contain">
          <div className="flex gap-2">
            <button
              type="button"
              className={action}
              disabled={disabled || block.headers.length >= 10}
              onClick={() =>
                onChange({
                  ...block,
                  headers: [...block.headers, ""],
                  rows: block.rows.map((row) => [...row, ""]),
                })
              }
            >
              افزودن ستون
            </button>

            <button
              type="button"
              className={action}
              disabled={disabled || block.headers.length <= 1}
              onClick={() =>
                onChange({
                  ...block,
                  headers: block.headers.slice(0, -1),
                  rows: block.rows.map((row) => row.slice(0, -1)),
                })
              }
            >
              حذف ستون آخر
            </button>
          </div>

          <div className="min-w-[440px] space-y-2">
            <div className="flex gap-1">
              {block.headers.map((head, index) => (
                <input
                  key={index}
                  aria-label={`سرستون ${index + 1}`}
                  className={field}
                  disabled={disabled}
                  maxLength={200}
                  value={head}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      headers: block.headers.map((v, i) => (i === index ? e.target.value : v)),
                    })
                  }
                />
              ))}
            </div>

            {block.rows.map((row, rowIndex) => (
              <div key={rowIndex} className="flex gap-1">
                {row.map((cell, colIndex) => (
                  <input
                    key={colIndex}
                    aria-label={`سطر ${rowIndex + 1} ستون ${colIndex + 1}`}
                    className={field}
                    disabled={disabled}
                    maxLength={1000}
                    value={cell}
                    onChange={(e) =>
                      onChange({
                        ...block,
                        rows: block.rows.map((r, i) =>
                          i === rowIndex
                            ? r.map((c, j) => (j === colIndex ? e.target.value : c))
                            : r,
                        ),
                      })
                    }
                  />
                ))}
                <button
                  type="button"
                  className={action}
                  disabled={disabled || block.rows.length <= 1}
                  onClick={() =>
                    onChange({
                      ...block,
                      rows: block.rows.filter((_, i) => i !== rowIndex),
                    })
                  }
                >
                  حذف
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            className={action}
            disabled={disabled || block.rows.length >= 50}
            onClick={() =>
              onChange({
                ...block,
                rows: [...block.rows, block.headers.map(() => "")],
              })
            }
          >
            افزودن سطر
          </button>
        </div>
      );

    case "image":
      return (
        <div className="space-y-2">
          <BlogImagePicker
            value={block.media_id}
            disabled={disabled}
            onChange={(id) => onChange({ ...block, media_id: id })}
          />
          <input
            aria-label="متن جایگزین تصویر"
            className={field}
            value={block.alt}
            disabled={disabled}
            maxLength={500}
            onChange={(e) => onChange({ ...block, alt: e.target.value })}
          />
          <input
            aria-label="توضیح تصویر (اختیاری)"
            className={field}
            value={block.caption ?? ""}
            disabled={disabled}
            maxLength={1000}
            onChange={(e) =>
              onChange({
                ...block,
                caption: e.target.value || undefined,
              })
            }
          />
        </div>
      );

    case "product_card":
      return (
        <div className="space-y-3 rounded-xl border border-border bg-canvas p-3">
          {block.product_id ? (
            <div className="rounded-xl border border-border bg-surface p-3">
              <p className="mb-2 text-xs font-medium text-muted">محصول انتخاب‌شده</p>

              <BlogProductLabel id={block.product_id} />
            </div>
          ) : (
            <p className="text-sm font-semibold text-ink">
              برای این کارت یک محصول منتشرشده انتخاب کنید.
            </p>
          )}

          <BlogProductPicker
            value={block.product_id}
            disabled={disabled}
            onChange={(id) =>
              onChange({
                ...block,
                product_id: id,
              })
            }
          />
        </div>
      );
    case "related_products":
      return (
        <div className="space-y-2">
          {block.product_ids.map((id, index) => (
            <div key={`${index}-${id}`} className="rounded-lg border border-border p-2">
              <BlogProductPicker
                value={id}
                disabled={disabled}
                onChange={(next) => {
                  if (next && block.product_ids.some((v, i) => v === next && i !== index)) return;
                  onChange({
                    ...block,
                    product_ids: block.product_ids
                      .map((v, i) => (i === index ? next : v))
                      .filter(Boolean),
                  });
                }}
              />
            </div>
          ))}

          {block.product_ids.length < 12 && (
            <BlogProductPicker
              value=""
              disabled={disabled}
              onChange={(id) => {
                if (id && !block.product_ids.includes(id)) {
                  onChange({
                    ...block,
                    product_ids: [...block.product_ids, id],
                  });
                }
              }}
            />
          )}
        </div>
      );

    default: {
      const impossible: never = block;
      return <p role="alert">Unsupported block: {String(impossible)}</p>;
    }
  }
}

export function ArticleContentPreview({
  value,
  articleMode = false,
}: {
  value: ArticleContent;
  articleMode?: boolean;
}) {
  return (
    <section
      aria-label={articleMode ? "محتوای مقاله" : "پیش‌نمایش محلی"}
      className={
        articleMode
          ? "space-y-7 bg-white text-slate-800 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-bold [&_h4]:mt-6 [&_h4]:text-lg [&_h4]:font-bold [&_p]:leading-9 [&_table]:w-full"
          : "space-y-3 rounded-xl border border-border bg-surface p-4"
      }
    >
      {!articleMode && (
        <p className="text-xs text-muted">
          پیش‌نمایش محلی شامل تغییرات ذخیره‌نشده است؛ پیش‌نمایش انتشار نیست.
        </p>
      )}

      {value.blocks.map((block) => {
        switch (block.type) {
          case "heading": {
            const Tag = block.level === 2 ? "h2" : block.level === 3 ? "h3" : "h4";
            return (
              <Tag key={block.id} className="font-bold">
                {block.text}
              </Tag>
            );
          }

          case "paragraph":
            return (
              <p key={block.id} className="whitespace-pre-wrap leading-8">
                {block.children.map((part, i) => (
                  <span key={i}>
                    {part.text}
                    {part.type === "product_link" ? ` [محصول ${part.product_id}]` : ""}
                  </span>
                ))}
              </p>
            );

          case "bullet_list":
            return (
              <ul key={block.id} className="list-inside list-disc">
                {block.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            );

          case "numbered_list":
            return (
              <ol key={block.id} className="list-inside list-decimal">
                {block.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            );

          case "quote":
            return (
              <blockquote key={block.id} className="border-r-4 border-brand pr-4">
                {block.text}
                {block.attribution && <footer className="text-xs">{block.attribution}</footer>}
              </blockquote>
            );

          case "table":
            return (
              <div
                key={block.id}
                className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain"
              >
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      {block.headers.map((head, i) => (
                        <th key={i} className="border p-2">
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, i) => (
                      <tr key={i}>
                        {row.map((cell, j) => (
                          <td key={j} className="border p-2">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case "image":
            return (
              <figure key={block.id}>
                {/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(block.media_id) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/media/${encodeURIComponent(block.media_id)}`}
                    alt={block.alt}
                    className="block h-auto max-h-80 w-auto max-w-full rounded object-contain"
                  />
                )}

                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );

          case "product_card":
            return articleMode ? (
              <div
                key={block.id}
                className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-xl text-rose-700">
                  ◇
                </div>
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-xs text-slate-500">محصول معرفی‌شده در مقاله</p>
                  <BlogProductLabel id={block.product_id} />
                </div>
              </div>
            ) : (
              <p key={block.id} className="rounded-lg border p-3">
                کارت محصول: {block.product_id}
              </p>
            );

          case "related_products":
            return (
              <div key={block.id} className="rounded-lg border p-3">
                محصولات مرتبط:
                <ul>
                  {block.product_ids.map((id) => (
                    <li key={id} className="break-all text-xs">
                      {id}
                    </li>
                  ))}
                </ul>
              </div>
            );

          default: {
            const impossible: never = block;
            return <span key={String(impossible)} />;
          }
        }
      })}
    </section>
  );
}

function SortableArticleBlock({
  id,
  disabled,
  children,
}: {
  id: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={isDragging ? "relative z-20 rounded-2xl shadow-xl ring-2 ring-brand" : ""}
    >
      <div className="mb-2 flex justify-start">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={disabled}
          className="cursor-grab touch-none rounded-lg border border-brand/50 px-3 py-2 text-xs font-semibold text-brand active:cursor-grabbing disabled:opacity-40"
          aria-label="جابه‌جایی بلوک"
        >
          ⠿ جابه‌جایی
        </button>
      </div>

      {children}
    </div>
  );
}
export function ArticleContentEditor({ value, onChange, disabled = false }: Props) {
  const [preview, setPreview] = useState(false);
  const [addType, setAddType] = useState<ArticleBlockType>("paragraph");
  const result = articleContentSchema.safeParse(value);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 7 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function dragEnd(event: DragEndEvent) {
    if (disabled || !event.over) return;
    if (event.active.id === event.over.id) return;

    const from = value.blocks.findIndex((block) => block.id === event.active.id);

    const to = value.blocks.findIndex((block) => block.id === event.over?.id);

    if (from < 0 || to < 0) return;

    onChange({
      ...value,
      blocks: moveArticleBlock(value.blocks, from, to),
    });
  }
  function replace(next: ArticleBlock) {
    onChange({
      ...value,
      blocks: value.blocks.map((block) => (block.id === next.id ? next : block)),
    });
  }

  return (
    <section
      dir="rtl"
      className="w-full min-w-0 max-w-full space-y-5 rounded-2xl border border-border p-3 [overflow-wrap:anywhere] sm:p-5 [&_textarea]:min-h-32 [&_textarea]:min-w-0 [&_textarea]:resize-y [&_textarea]:leading-8 [&_input]:min-w-0 [&_img]:max-w-full [&_pre]:max-w-full [&_pre]:overflow-x-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">محتوای مقاله ({value.blocks.length}/200 بلوک)</h2>

        <button type="button" className={action} onClick={() => setPreview((value) => !value)}>
          {preview ? "بازگشت به ویرایش" : "پیش‌نمایش محلی"}
        </button>
      </div>

      {preview ? (
        <ArticleContentPreview value={value} />
      ) : (
        <div className="space-y-4">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd}>
            <SortableContext
              items={value.blocks.map((block) => block.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4">
                {value.blocks.map((block, index) => (
                  <SortableArticleBlock key={block.id} id={block.id} disabled={disabled}>
                    <div className="w-full min-w-0 max-w-full space-y-4 rounded-2xl border border-border bg-surface p-3 sm:p-5">
                      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:flex-wrap lg:items-center lg:gap-3 [&>button]:w-full lg:[&>button]:w-auto">
                        <strong className="col-span-2 mb-1 min-w-0 break-words text-sm font-bold text-ink sm:col-span-4 lg:col-span-1 lg:mb-0 lg:ml-auto">
                          {index + 1}. {names[block.type]}
                        </strong>

                        <button
                          type="button"
                          className={action}
                          disabled={disabled || index === 0}
                          onClick={() =>
                            onChange({
                              ...value,
                              blocks: moveArticleBlock(value.blocks, index, index - 1),
                            })
                          }
                        >
                          بالا
                        </button>

                        <button
                          type="button"
                          className={action}
                          disabled={disabled || index === value.blocks.length - 1}
                          onClick={() =>
                            onChange({
                              ...value,
                              blocks: moveArticleBlock(value.blocks, index, index + 1),
                            })
                          }
                        >
                          پایین
                        </button>

                        <button
                          type="button"
                          className={action}
                          disabled={disabled || value.blocks.length >= 200}
                          onClick={() =>
                            onChange({
                              ...value,
                              blocks: [
                                ...value.blocks.slice(0, index + 1),
                                duplicateArticleBlock(block),
                                ...value.blocks.slice(index + 1),
                              ],
                            })
                          }
                        >
                          کپی
                        </button>

                        <button
                          type="button"
                          className={action}
                          disabled={disabled}
                          onClick={() =>
                            onChange({
                              ...value,
                              blocks: value.blocks.filter((item) => item.id !== block.id),
                            })
                          }
                        >
                          حذف
                        </button>
                      </div>

                      <BlockFields
                        block={block}
                        disabled={disabled}
                        onChange={replace}
                        onAddCard={(productId) => {
                          if (value.blocks.length >= 200) return;

                          const card = {
                            ...newArticleBlock("product_card"),
                            product_id: productId,
                          } as ArticleBlock;

                          onChange({
                            ...value,
                            blocks: [
                              ...value.blocks.slice(0, index + 1),
                              card,
                              ...value.blocks.slice(index + 1),
                            ],
                          });
                        }}
                      />
                    </div>
                  </SortableArticleBlock>
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <select
              aria-label="نوع بلوک جدید"
              value={addType}
              className={field}
              disabled={disabled}
              onChange={(e) => setAddType(e.target.value as ArticleBlockType)}
            >
              {kinds.map((type) => (
                <option key={type} value={type}>
                  {names[type]}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={action}
              disabled={disabled || value.blocks.length >= 200}
              onClick={() =>
                onChange({
                  ...value,
                  blocks: [...value.blocks, newArticleBlock(addType)],
                })
              }
            >
              افزودن بلوک
            </button>
          </div>
        </div>
      )}

      {!result.success && (
        <div role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <p>برخی بلوک‌ها ناقص یا نامعتبر هستند؛ قبل از ذخیره اصلاح کنید.</p>
          <ul className="mt-2 list-inside list-disc">
            {result.error.issues.slice(0, 5).map((issue, i) => (
              <li key={i}>
                {issue.path.join(".")}: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
