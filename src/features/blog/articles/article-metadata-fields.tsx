"use client";

import { ReferenceSelect } from "./reference-select";
import { BlogImagePicker } from "./content-pickers";
import { input, type Fields } from "./article-form-utils";
import { t } from "./copy";

type Props = {
  id?: string;
  busy: boolean;
  fields: Fields;

  change: (patch: Partial<Fields>) => void;
  changeTitle: (value: string) => void;
  setSlugManual: (manual: boolean) => void;
  onCoverUploadingChange: (uploading: boolean) => void;
};

export function ArticleMetadataFields({
  id,
  busy,
  fields,
  change,
  changeTitle,
  setSlugManual,
  onCoverUploadingChange,
}: Props) {
  return (
    <>
      <label className="block text-sm font-medium text-ink">
        {t.title}

        <input
          className={input}
          value={fields.title}
          required
          maxLength={200}
          disabled={busy && !id}
          onChange={(event) => changeTitle(event.target.value)}
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        {t.excerpt}

        <textarea
          className={`${input} min-h-36 resize-y leading-8`}
          rows={5}
          value={fields.excerpt}
          maxLength={500}
          disabled={busy && !id}
          onChange={(event) => change({ excerpt: event.target.value })}
        />
      </label>

      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <ReferenceSelect
          singleInput
          searchScope="articles-edit"
          kind="authors"
          label="نویسنده"
          disabled={busy && !id}
          value={fields.author_id}
          onChange={(value) => change({ author_id: value })}
        />

        <ReferenceSelect
          singleInput
          searchScope="articles-edit"
          kind="categories"
          label="دسته‌بندی"
          disabled={busy && !id}
          value={fields.category_id}
          onChange={(value) => change({ category_id: value })}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-ink">تصویر شاخص مقاله</p>
        <BlogImagePicker
          value={fields.cover_media_id}
          disabled={busy && !id}
          onChange={(mediaId) => change({ cover_media_id: mediaId })}
          onUploadStateChange={onCoverUploadingChange}
        />
      </div>
      <label className="block text-sm font-medium text-ink">
        {t.seoTitle}

        <input
          className={input}
          maxLength={100}
          value={fields.seo_title}
          disabled={busy && !id}
          onChange={(event) => change({ seo_title: event.target.value })}
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        {t.seoDescription}

        <textarea
          className={`${input} min-h-32 resize-y leading-8`}
          rows={4}
          maxLength={300}
          value={fields.seo_description}
          disabled={busy && !id}
          onChange={(event) => change({ seo_description: event.target.value })}
        />
      </label>
    </>
  );
}
