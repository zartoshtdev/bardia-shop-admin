/*
 * ==================================================
 * 01. ENTITY LABELS
 * ==================================================
 */

const entityLabels: Record<string, string> = {
  article: "مقالات وبلاگ",
  articles: "مقالات وبلاگ",
  blog_article: "مقالات وبلاگ",
  blog_articles: "مقالات وبلاگ",

  author: "نویسندگان وبلاگ",
  authors: "نویسندگان وبلاگ",
  blog_author: "نویسندگان وبلاگ",
  blog_authors: "نویسندگان وبلاگ",

  blog_category: "دسته‌بندی‌های وبلاگ",
  blog_categories: "دسته‌بندی‌های وبلاگ",
  article_category: "دسته‌بندی‌های وبلاگ",
  article_categories: "دسته‌بندی‌های وبلاگ",

  generation_job: "تولید مقاله با هوش مصنوعی",
  generation_jobs: "تولید مقاله با هوش مصنوعی",
  article_generation: "تولید مقاله با هوش مصنوعی",

  brands: "برندها",
  categories: "دسته‌بندی‌ها",
  attribute: "ویژگی‌ها",
  product: "محصولات",
  lot: "سری‌های انبار",
  order: "سفارش‌ها",
  media: "تصاویر",
  settings: "تنظیمات فروشگاه",
  session: "نشست مدیریت",
  owner: "مالک فروشگاه",
};

export const entityOptions = [
  ["article_generation_job", "تولید مقاله با هوش مصنوعی"],
  ["article", "مقالات وبلاگ"],
  ["articles", "مقالات وبلاگ (جمع)"],
  ["blog_article", "مقالات وبلاگ (کد جایگزین)"],

  ["author", "نویسندگان وبلاگ"],
  ["authors", "نویسندگان وبلاگ (جمع)"],

  ["blog_category", "دسته‌بندی‌های وبلاگ"],
  ["blog_categories", "دسته‌بندی‌های وبلاگ (جمع)"],

  ["generation_job", "تولید مقاله با هوش مصنوعی"],
  ["generation_jobs", "تولید مقاله با هوش مصنوعی (جمع)"],

  ["brands", "برندها"],
  ["categories", "دسته‌بندی‌ها"],
  ["attribute", "ویژگی‌ها"],
  ["product", "محصولات"],
  ["lot", "سری‌های انبار"],
  ["order", "سفارش‌ها"],
  ["media", "تصاویر"],
  ["settings", "تنظیمات فروشگاه"],
  ["session", "نشست مدیریت"],
  ["owner", "مالک فروشگاه"],
] as const;

/*
 * ==================================================
 * 02. ACTION LABELS
 * ==================================================
 */

const actionLabels: Record<string, string> = {
  published: "انتشار",
  unpublished: "لغو انتشار",
  scheduled: "زمان‌بندی انتشار",
  cancelled: "لغو",
  canceled: "لغو",
  restored: "بازیابی",
  saved: "ذخیره",
  submitted: "ثبت",
  retried: "تلاش مجدد",
  completed: "تکمیل",
  failed: "ناموفق",
  generated: "تولید",
  started: "شروع",
  approved: "تأیید",
  rejected: "رد",
  duplicated: "تکثیر",

  created: "ایجاد",
  updated: "ویرایش",
  deleted: "حذف",
  archived: "بایگانی",

  "lot.created": "ایجاد سری انبار",
  "lot.updated": "ویرایش سری انبار",
  "stock.adjusted": "اصلاح موجودی",

  "order.created": "ثبت سفارش",
  "order.cancelled": "لغو سفارش",
  "order.shipped": "ارسال سفارش",
  "order.reallocated": "تخصیص مجدد موجودی",

  uploaded: "بارگذاری تصویر",

  "settings.updated": "تغییر تنظیمات فروشگاه",

  login: "ورود موفق",

  "password.changed": "تغییر رمز عبور",
  "owner.bootstrapped": "راه‌اندازی حساب مالک",
  "owner.phone_changed": "تغییر شماره مالک",
};

/*
 * ==================================================
 * 03. ACTOR LABELS
 * ==================================================
 */

const actorLabels: Record<string, string> = {
  "shared-admin": "حساب مدیریت",
  guest: "مشتری مهمان",
  "owner-otp": "مالک فروشگاه",
  "technical-operator": "اپراتور فنی",
};

/*
 * ==================================================
 * 04. CHANGED FIELD LABELS
 * ==================================================
 */

export const fieldLabels: Record<string, string> = {
  name: "نام",
  title: "عنوان",
  description: "توضیحات",

  store_name: "نام فروشگاه",
  store_phone: "شماره تماس فروشگاه",

  on_hand: "موجودی فیزیکی",
  available: "موجودی قابل عرضه",
  held: "موجودی رزروشده",
  committed: "موجودی تعهدشده",

  sellable: "قابل فروش",
  status: "وضعیت",

  price_toman: "قیمت",
  compare_at_price_toman: "قیمت قبل از تخفیف",

  quantity: "تعداد",
  delta: "میزان تغییر",

  reservation_minutes: "مدت رزرو کالا",
  expiry_warning_days: "روزهای هشدار انقضا",

  expires_on: "تاریخ انقضا",
  expiry_date: "تاریخ انقضا",

  reason: "دلیل",
  note: "توضیح",
  tracking: "اطلاعات پیگیری",

  old_status: "وضعیت قبلی",
  new_status: "وضعیت جدید",

  variants: "تنوع‌های محصول",
  attributes: "ویژگی‌های محصول",
  images: "تصاویر محصول",
  allocations: "تخصیص موجودی",
};

/*
 * ==================================================
 * 06. DISPLAY LABELS
 * ==================================================
 */

export function getEntityLabel(value: string): string {
  const entity = value.trim().toLowerCase();

  const blogLabels: Record<string, string> = {
    article_generation_job: "تولید مقاله با هوش مصنوعی",
    article_generation_jobs: "تولید مقاله با هوش مصنوعی",
    generation_job: "تولید مقاله با هوش مصنوعی",
    generation_jobs: "تولید مقاله با هوش مصنوعی",
    article_generation: "تولید مقاله با هوش مصنوعی",

    article: "مقالات وبلاگ",
    articles: "مقالات وبلاگ",
    blog_article: "مقالات وبلاگ",
    blog_articles: "مقالات وبلاگ",

    article_revision: "نسخه‌های مقاله",
    article_revisions: "نسخه‌های مقاله",

    blog_author: "نویسندگان وبلاگ",
    blog_authors: "نویسندگان وبلاگ",

    blog_category: "دسته‌بندی‌های وبلاگ",
    blog_categories: "دسته‌بندی‌های وبلاگ",
  };

  return blogLabels[entity] ?? entityLabels[entity] ?? "سایر بخش‌ها";
}

export function getActionLabel(value: string, entityValue = ""): string {
  const action = value.trim().toLowerCase();
  const entity = entityValue.trim().toLowerCase();

  if (!action) {
    return "عملیات نامشخص";
  }

  const generationEntities = new Set([
    "article_generation_job",
    "article_generation_jobs",
    "generation_job",
    "generation_jobs",
    "article_generation",
  ]);

  const articleEntities = new Set([
    "article",
    "articles",
    "blog_article",
    "blog_articles",
    "article_revision",
    "article_revisions",
  ]);

  const orderEntities = new Set(["order", "orders"]);

  const parts = action.split(/[._:/-]/).filter(Boolean);

  const last = parts[parts.length - 1] ?? action;

  const has = (...values: string[]) => parts.some((part) => values.includes(part));

  const generation =
    generationEntities.has(entity) ||
    action.includes("generation_job") ||
    action.includes("article_generation");

  const article = articleEntities.has(entity) || has("article", "articles");

  const order = orderEntities.has(entity) || has("order", "orders");

  const schedule = has("schedule", "scheduled", "scheduling");

  const cancellation = has("cancel", "cancelled", "canceled", "cancellation") || action === "لغو";

  const cancellationRequested = cancellation && has("request", "requested", "requesting");

  // A cancellation request is not a completed cancellation.

  if (cancellationRequested && generation) {
    return "درخواست لغو تولید مقاله با هوش مصنوعی";
  }

  // Exact cancellation labels based on the event context.

  if (cancellation) {
    if (generation) {
      return "لغو تولید مقاله با هوش مصنوعی";
    }

    if (article && schedule) {
      return "لغو زمان‌بندی انتشار مقاله";
    }

    if (order) {
      return "لغو سفارش";
    }

    if (article) {
      return "لغو عملیات مقاله با نوع نامشخص";
    }

    return "لغو عملیات با موضوع نامشخص";
  }

  // Existing exact translations are retained.

  const exact = actionLabels[action];

  const genericLabels = new Set(["ایجاد", "ویرایش", "حذف", "بایگانی", "لغو"]);

  if (exact && !genericLabels.has(exact)) {
    return exact;
  }

  const verbs: Record<string, string> = {
    create: "ایجاد",
    created: "ایجاد",
    add: "افزودن",
    added: "افزودن",

    update: "ویرایش",
    updated: "ویرایش",
    edit: "ویرایش",
    edited: "ویرایش",

    delete: "حذف",
    deleted: "حذف",
    remove: "حذف",
    removed: "حذف",

    save: "ذخیره",
    saved: "ذخیره",

    publish: "انتشار",
    published: "انتشار",

    unpublish: "لغو انتشار",
    unpublished: "لغو انتشار",

    schedule: "زمان‌بندی انتشار",
    scheduled: "زمان‌بندی انتشار",

    archive: "بایگانی",
    archived: "بایگانی",

    restore: "بازیابی",
    restored: "بازیابی",

    start: "شروع",
    started: "شروع",

    complete: "تکمیل",
    completed: "تکمیل",
    succeed: "تکمیل",
    succeeded: "تکمیل",

    fail: "ناموفق بودن",
    failed: "ناموفق بودن",

    retry: "تلاش مجدد",
    retried: "تلاش مجدد",

    generate: "تولید",
    generated: "تولید",

    upload: "بارگذاری",
    uploaded: "بارگذاری",
  };

  const operation = verbs[last] ?? verbs[action];

  // Generation operations.

  if (generation) {
    if (has("retry", "retried")) {
      return "تلاش مجدد برای تولید مقاله";
    }

    if (has("start", "started")) {
      return "شروع تولید مقاله با هوش مصنوعی";
    }

    if (has("complete", "completed", "succeed", "succeeded")) {
      return "تکمیل تولید مقاله با هوش مصنوعی";
    }

    if (has("fail", "failed")) {
      return "ناموفق بودن تولید مقاله با هوش مصنوعی";
    }

    if (has("generate", "generated")) {
      return "تولید مقاله با هوش مصنوعی";
    }

    if (operation) {
      return `${operation} فرایند تولید مقاله`;
    }

    return "عملیات نامشخص تولید مقاله با هوش مصنوعی";
  }

  // Article operations.

  if (article && operation) {
    if (operation === "زمان‌بندی انتشار") {
      return "زمان‌بندی انتشار مقاله";
    }

    if (operation === "لغو انتشار") {
      return "لغو انتشار مقاله";
    }

    return `${operation} مقاله`;
  }

  // Other management entities.

  const subjects: Record<string, string> = {
    order: "سفارش",
    orders: "سفارش",

    product: "محصول",
    products: "محصول",

    brand: "برند",
    brands: "برند",

    category: "دسته‌بندی",
    categories: "دسته‌بندی",

    blog_category: "دسته‌بندی وبلاگ",
    blog_categories: "دسته‌بندی وبلاگ",

    blog_author: "نویسنده وبلاگ",
    blog_authors: "نویسنده وبلاگ",

    lot: "سری انبار",
    attribute: "ویژگی",
    media: "تصویر",
  };

  if (operation && subjects[entity]) {
    return `${operation} ${subjects[entity]}`;
  }

  if (exact) {
    return exact;
  }

  return operation ?? "عملیات شناسایی‌نشده";
}
export function getActorLabel(value: string): string {
  return actorLabels[value] ?? "عامل دیگر";
}
