"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import { fetchEvents, retryDelivery, safeJobError } from "./client";

import type { DeliveryPage } from "./contracts";

const button = "rounded-xl border border-border px-3 py-2 text-sm disabled:opacity-50";

const states: Record<string, string> = {
  pending: "در انتظار",
  delivering: "در حال تحویل",
  delivered: "تحویل‌شده",
  failed: "تحویل ناموفق",
};

export function EventsPanel() {
  const [page, setPage] = useState(1);

  const [data, setData] = useState<DeliveryPage | null>(null);

  const [loading, setLoading] = useState(false);

  const [workingId, setWorkingId] = useState<string | null>(null);

  const [error, setError] = useState("");

  const lock = useRef(false);

  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    void fetchEvents(
      {
        page,
        limit: 20,
        sort: "newest",
      },
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setData(null);

          setError(safeJobError(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, refresh]);

  async function retry(id: string) {
    if (lock.current) {
      return;
    }

    const item = data?.items.find((row) => row.id === id);

    if (!item || item.state !== "failed") {
      return;
    }

    lock.current = true;
    setWorkingId(id);
    setError("");

    try {
      await retryDelivery(id);

      setRefresh((v) => v + 1);
    } catch (cause) {
      setError(safeJobError(cause));
    } finally {
      lock.current = false;
      setWorkingId(null);
    }
  }

  return (
    <div dir="rtl" className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">رویدادهای تحویل انتشار</h1>
      </header>

      <button
        type="button"
        disabled={loading}
        className={button}
        onClick={() => setRefresh((v) => v + 1)}
      >
        دریافت رویدادهای جدید
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && (
        <p role="status" className="text-sm text-muted">
          در حال بارگذاری...
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[680px] text-right text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="p-3">وضعیت</th>
              <th className="p-3">نوع</th>
              <th className="p-3">مقاله</th>
              <th className="p-3">تلاش‌ها</th>
              <th className="p-3">زمان</th>
              <th className="p-3">عملیات</th>
            </tr>
          </thead>

          <tbody>
            {data?.items.map((event) => (
              <tr key={event.id} className="border-b border-border">
                <td className="p-3">{states[event.state]}</td>

                <td className="p-3 break-all">{event.kind}</td>

                <td className="p-3">
                  {event.article_id ? (
                    <Link className="text-brand" href={`/blog/articles/${event.article_id}`}>
                      مشاهده مقاله
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>

                <td className="p-3">{event.attempts}</td>

                <td className="p-3 whitespace-nowrap">
                  {new Date(event.created_at).toLocaleString("fa-IR")}
                </td>

                <td className="p-3">
                  {event.state === "failed" && (
                    <button
                      className={button}
                      disabled={workingId !== null}
                      type="button"
                      onClick={() => void retry(event.id)}
                    >
                      تلاش دوباره برای تحویل
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {data?.items.length === 0 && (
          <p className="p-5 text-sm text-muted">رویدادی ثبت نشده است.</p>
        )}
      </div>

      <div className="flex items-center gap-3 text-sm">
        <button
          type="button"
          disabled={page <= 1 || loading}
          className={button}
          onClick={() => setPage((p) => p - 1)}
        >
          قبلی
        </button>

        <span>
          {page} / {data?.pages ?? 0}
        </span>

        <button
          type="button"
          disabled={!data || page >= data.pages || loading}
          className={button}
          onClick={() => setPage((p) => p + 1)}
        >
          بعدی
        </button>
      </div>
    </div>
  );
}
