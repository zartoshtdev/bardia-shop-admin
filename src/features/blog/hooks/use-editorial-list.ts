"use client";

import { useWorkspaceListState } from "@/features/admin-shell/shared/lib/workspace-list-state";

import { useEffect, useState } from "react";

import { fetchEditorial } from "../api/editorial-api";

import type {
  EditorialKind,
  EditorialPage,
  EditorialQuery,
  EditorialStatus,
} from "../schemas/editorial";

import { editorialError } from "../shared/editorial-errors";

type Filters = EditorialQuery & {
  q: string;
  status: EditorialStatus;
};

type LoadState = "loading" | "ready" | "error";

const defaults: Filters = {
  page: 1,
  limit: 20,
  sort: "newest",
  q: "",
  status: "all",
};

export function useEditorialList(kind: EditorialKind) {
  const [filters, setFilters] = useWorkspaceListState<Filters>(`blog:editorial:${kind}`, defaults);

  const [revision, setRevision] = useState(0);

  const [data, setData] = useState<EditorialPage | null>(null);

  const [loadState, setLoadState] = useState<LoadState>("loading");

  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(
      () => {
        void fetchEditorial(
          kind,
          {
            page: filters.page,
            limit: filters.limit,
            sort: filters.sort,

            ...(filters.q.trim() ? { q: filters.q.trim() } : {}),

            ...(filters.status === "all" ? {} : { active: filters.status }),
          },
          controller.signal,
        )
          .then((result) => {
            if (controller.signal.aborted) {
              return;
            }

            setData(result);
            setError("");
            setLoadState("ready");
          })
          .catch((cause: unknown) => {
            if (controller.signal.aborted) {
              return;
            }

            setError(editorialError(cause, "read"));

            setLoadState("error");
          });
      },
      filters.q.trim() ? 300 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [kind, filters, revision]);

  function update(next: Partial<Filters>) {
    setFilters((old) => ({
      ...old,
      ...next,
    }));

    setLoadState("loading");
    setError("");
  }

  function reload() {
    setLoadState("loading");
    setError("");
    setRevision((old) => old + 1);
  }

  return {
    filters,
    update,
    reload,
    data,
    loadState,
    error,
  };
}
