"use client";

import { useWorkspaceListState } from "@/features/admin-shell/shared/lib/workspace-list-state";

import { useEffect, useMemo, useRef, useState } from "react";

import { Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";

import { ApiError } from "@/shared/lib/api/api-error";

import { createBrand, deleteBrand, getBrands, updateBrand } from "../api/brands-api";

import type { Brand } from "../schemas/brand-schema";

import { BRAND_PAGE_SIZE, paginateBrands, searchBrands } from "../shared/lib/brand-list";

import { BrandDialog, type BrandDialogMode } from "./brand-dialog";

type LoadingState = "loading" | "ready" | "error";

const dateFormatter = new Intl.DateTimeFormat("fa-IR", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

const numberFormatter = new Intl.NumberFormat("fa-IR");

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

function getBrandErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.";
  }

  switch (error.code) {
    case "DUPLICATE":
      return "برندی با این نام از قبل ثبت شده است.";

    case "IN_USE":
      return "این برند به محصول متصل است و فعلاً قابل حذف نیست.";

    case "RETRY":
      return "به دلیل تغییر هم‌زمان اطلاعات، عملیات انجام نشد. پس از بررسی دوباره تلاش کنید.";

    case "RATE_LIMIT":
      return "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.";

    case "INVALID_RESPONSE":
      return "پاسخ دریافت‌شده از سرور معتبر نیست.";
  }

  switch (error.status) {
    case 400:
      return "اطلاعات واردشده معتبر نیست.";

    case 401:
      return "نشست مدیریت معتبر نیست. لطفاً دوباره وارد شوید.";

    case 403:
      return "اجازه انجام این عملیات را ندارید.";

    case 404:
      return "برند موردنظر پیدا نشد. فهرست را به‌روزرسانی کنید.";

    case 429:
      return "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.";

    default:
      return "انجام درخواست با مشکل مواجه شد. لطفاً وضعیت سرور را بررسی کنید.";
  }
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

function isOutcomeUncertain(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }

  return error.status === null || error.status >= 500;
}

export function BrandsManager() {
  const [brands, setBrands] = useState<Brand[]>([]);

  const [loadingState, setLoadingState] = useState<LoadingState>("loading");

  const [loadingError, setLoadingError] = useState<string | null>(null);

  const [reloadVersion, setReloadVersion] = useState(0);

  const [query, setQuery] = useWorkspaceListState("brands:query", "");

  const [requestedPage, setRequestedPage] = useWorkspaceListState("brands:page", 1);

  const [dialog, setDialog] = useState<BrandDialogMode | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const [dialogError, setDialogError] = useState<string | null>(null);

  const [outcomeUnknown, setOutcomeUnknown] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);

  const operationInFlightRef = useRef(false);

  useEffect(() => {
    let active = true;

    void getBrands().then(
      (result) => {
        if (!active) return;

        setBrands(result);
        setLoadingError(null);
        setLoadingState("ready");
      },
      (error: unknown) => {
        if (!active) return;

        if (isUnauthorized(error)) {
          window.location.replace("/login");
          return;
        }

        setLoadingError(getBrandErrorMessage(error));
        setLoadingState("error");
      },
    );

    return () => {
      active = false;
    };
  }, [reloadVersion]);

  function reloadBrands() {
    setLoadingState("loading");

    setReloadVersion((current) => current + 1);
  }

  function openDialog(nextDialog: BrandDialogMode) {
    if (operationInFlightRef.current) {
      return;
    }

    setDialog(nextDialog);
    setDialogError(null);
    setOutcomeUnknown(false);
    setNotice(null);
  }

  function closeDialog() {
    if (operationInFlightRef.current) {
      return;
    }

    setDialog(null);
    setDialogError(null);
    setOutcomeUnknown(false);
  }

  async function submitDialog(value: string): Promise<void> {
    if (dialog === null || operationInFlightRef.current || outcomeUnknown) {
      return;
    }

    const currentDialog = dialog;

    if (currentDialog.kind === "edit" && value === currentDialog.brand.name) {
      return;
    }

    operationInFlightRef.current = true;

    setSubmitting(true);
    setDialogError(null);

    try {
      let successMessage: string;

      if (currentDialog.kind === "create") {
        await createBrand({
          name: value,
        });

        successMessage = "برند جدید با موفقیت ایجاد شد.";
      } else if (currentDialog.kind === "edit") {
        await updateBrand(currentDialog.brand.id, {
          name: value,
        });

        successMessage = "نام برند با موفقیت تغییر کرد.";
      } else {
        await deleteBrand(currentDialog.brand.id, {
          reason: value,
        });

        successMessage = "برند با موفقیت حذف شد.";
      }

      setDialog(null);
      setNotice(successMessage);

      reloadBrands();
    } catch (error) {
      if (isUnauthorized(error)) {
        window.location.replace("/login");
        return;
      }

      if (isOutcomeUncertain(error)) {
        setOutcomeUnknown(true);

        setDialogError(
          "نتیجه این درخواست قطعی نیست. ممکن است عملیات در سرور انجام شده باشد. برای جلوگیری از ثبت تکراری، پنجره را ببندید و فهرست به‌روزشده را بررسی کنید.",
        );

        reloadBrands();
      } else {
        setDialogError(getBrandErrorMessage(error));
      }
    } finally {
      operationInFlightRef.current = false;

      setSubmitting(false);
    }
  }

  const filteredBrands = useMemo(() => searchBrands(brands, query), [brands, query]);

  const pagination = useMemo(
    () => paginateBrands(filteredBrands, requestedPage, BRAND_PAGE_SIZE),
    [filteredBrands, requestedPage],
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div>
          <h2 className="text-xl font-bold text-ink">مدیریت برندها</h2>

          <p className="mt-2 text-sm leading-7 text-muted">ایجاد، ویرایش و حذف برندهای فروشگاه</p>

          {loadingState === "ready" && (
            <p className="mt-2 text-xs text-muted">مجموع برندها: {formatNumber(brands.length)}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => openDialog({ kind: "create" })}
          disabled={submitting}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
        >
          <Plus size={19} aria-hidden="true" />
          افزودن برند
        </button>
      </section>

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm font-medium text-green-800"
        >
          {notice}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full max-w-md space-y-2">
            <label htmlFor="brand-search" className="block text-sm font-semibold text-ink">
              جست‌وجوی برند
            </label>

            <div className="relative">
              <Search
                size={19}
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
              />

              <input
                id="brand-search"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setRequestedPage(1);
                }}
                placeholder="نام برند را جست‌وجو کنید..."
                className="h-12 w-full rounded-xl border border-border bg-surface py-3 pl-4 pr-11 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <p className="text-xs text-muted">جست‌وجو روی برندهای دریافت‌شده انجام می‌شود.</p>
          </div>

          <button
            type="button"
            onClick={reloadBrands}
            disabled={loadingState === "loading"}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              aria-hidden="true"
              className={
                loadingState === "loading" ? "animate-spin motion-reduce:animate-none" : ""
              }
            />
            به‌روزرسانی فهرست
          </button>
        </div>

        <div aria-busy={loadingState === "loading"}>
          {loadingState === "loading" ? (
            <div
              role="status"
              className="flex min-h-64 items-center justify-center px-6 text-center text-sm text-muted"
            >
              در حال دریافت فهرست برندها...
            </div>
          ) : loadingState === "error" ? (
            <div
              role="alert"
              className="flex min-h-64 flex-col items-center justify-center gap-4 px-6 py-10 text-center"
            >
              <p className="max-w-lg text-sm leading-7 text-red-700">{loadingError}</p>

              <button
                type="button"
                onClick={reloadBrands}
                className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand/90"
              >
                تلاش مجدد
              </button>
            </div>
          ) : brands.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
              <p className="font-semibold text-ink">هنوز برندی ثبت نشده است.</p>

              <p className="text-sm text-muted">برای شروع، اولین برند فروشگاه را ایجاد کنید.</p>

              <button
                type="button"
                onClick={() => openDialog({ kind: "create" })}
                className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand/90"
              >
                ایجاد اولین برند
              </button>
            </div>
          ) : pagination.total === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
              <p className="font-semibold text-ink">برندی با این نام پیدا نشد.</p>

              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setRequestedPage(1);
                }}
                className="min-h-11 rounded-xl border border-border px-5 text-sm text-ink hover:bg-canvas"
              >
                پاک کردن جست‌وجو
              </button>
            </div>
          ) : (
            <>
              {/* نمای کارتی موبایل و تبلت: همان داده و handlerهای جدول */}
              <ul
                aria-label="فهرست برندها"
                className="grid gap-3 p-4 sm:p-5 md:grid-cols-2 lg:hidden"
              >
                {pagination.items.map((brand) => (
                  <li
                    key={brand.id}
                    className="min-w-0 rounded-xl border border-border bg-surface p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted">نام برند</p>

                      <h3 className="mt-1 break-words text-base font-bold text-ink [overflow-wrap:anywhere]">
                        {brand.name}
                      </h3>
                    </div>

                    <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-muted">
                      <span>تاریخ ایجاد:</span>

                      <time dateTime={brand.created_at}>
                        {dateFormatter.format(new Date(brand.created_at))}
                      </time>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
                      <button
                        type="button"
                        onClick={() =>
                          openDialog({
                            kind: "edit",
                            brand,
                          })
                        }
                        disabled={submitting}
                        aria-label={`ویرایش برند ${brand.name}`}
                        className="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-border px-2 text-sm font-medium text-ink transition-colors hover:border-brand/40 hover:bg-brand/10 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
                      >
                        <Pencil size={17} aria-hidden="true" />
                        ویرایش
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openDialog({
                            kind: "delete",
                            brand,
                          })
                        }
                        disabled={submitting}
                        aria-label={`حذف برند ${brand.name}`}
                        className="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-border px-2 text-sm font-medium text-ink transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
                      >
                        <Trash2 size={17} aria-hidden="true" />
                        حذف
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* جدول فعلی برای دسکتاپ */}
              <div className="hidden w-full overflow-x-auto lg:block">
                <table className="w-full min-w-[650px] border-collapse text-right">
                  <thead className="bg-canvas">
                    <tr className="text-xs font-semibold text-muted">
                      <th scope="col" className="px-5 py-4 sm:px-6">
                        نام برند
                      </th>

                      <th scope="col" className="px-5 py-4">
                        تاریخ ایجاد
                      </th>

                      <th scope="col" className="px-5 py-4 text-left sm:px-6">
                        عملیات
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {pagination.items.map((brand) => (
                      <tr key={brand.id} className="transition-colors hover:bg-canvas/60">
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-semibold text-ink">{brand.name}</span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                          <time dateTime={brand.created_at}>
                            {dateFormatter.format(new Date(brand.created_at))}
                          </time>
                        </td>

                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openDialog({
                                  kind: "edit",
                                  brand,
                                })
                              }
                              disabled={submitting}
                              aria-label={`ویرایش برند ${brand.name}`}
                              title="ویرایش"
                              className="flex size-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-brand/10 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
                            >
                              <Pencil size={18} aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openDialog({
                                  kind: "delete",
                                  brand,
                                })
                              }
                              disabled={submitting}
                              aria-label={`حذف برند ${brand.name}`}
                              title="حذف"
                              className="flex size-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-red-700 disabled:opacity-50"
                            >
                              <Trash2 size={18} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* صفحه‌بندی مشترک موبایل و دسکتاپ */}
              <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-xs text-muted">
                  نمایش {formatNumber(pagination.start)} تا {formatNumber(pagination.end)} از{" "}
                  {formatNumber(pagination.total)} برند
                </p>

                {pagination.totalPages > 1 && (
                  <nav aria-label="صفحه‌بندی برندها" className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setRequestedPage(pagination.page - 1)}
                      disabled={pagination.page === 1}
                      className="min-h-10 rounded-lg border border-border px-4 text-xs text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      قبلی
                    </button>

                    <span className="text-xs font-medium text-muted">
                      صفحه {formatNumber(pagination.page)} از {formatNumber(pagination.totalPages)}
                    </span>

                    <button
                      type="button"
                      onClick={() => setRequestedPage(pagination.page + 1)}
                      disabled={pagination.page === pagination.totalPages}
                      className="min-h-10 rounded-lg border border-border px-4 text-xs text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      بعدی
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {dialog && (
        <BrandDialog
          key={dialog.kind === "create" ? "brand-create" : `${dialog.kind}-${dialog.brand.id}`}
          mode={dialog}
          busy={submitting}
          blocked={outcomeUnknown}
          error={dialogError}
          onClose={closeDialog}
          onValueChange={() => {
            setDialogError(null);
          }}
          onSubmit={submitDialog}
        />
      )}
    </div>
  );
}
