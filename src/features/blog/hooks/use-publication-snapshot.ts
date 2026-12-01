"use client";

import { useEffect, useState } from "react";

import { getArticle } from "../articles/client";
import { validateSavedArticle } from "../articles/publication-client";
import { publicationStateSchema, type PublicationValidation } from "../articles/publication-schema";
import { actionError } from "../articles/publication-messages";
import type { ArticleDetail } from "../articles/schema";

/**
 * Server-owned article and validation snapshot.
 * No publication mutation is performed by this hook.
 */
export function usePublicationSnapshot(id: string) {
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [validation, setValidation] = useState<PublicationValidation | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setArticle(null);
    setValidation(null);
    setLocked(true);

    void Promise.all([
      getArticle(id, controller.signal),
      validateSavedArticle(id, controller.signal),
    ])
      .then(([current, checked]) => {
        if (controller.signal.aborted) return;

        if (current.id !== id || !publicationStateSchema.safeParse(current).success) {
          setError("اطلاعات وضعیت سرور معتبر نیست؛ عملیات مسدود است.");
          return;
        }

        setArticle(current);
        setValidation(checked);
        setLocked(false);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(actionError(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id, reload]);

  function reloadFromServer(busy: boolean) {
    if (busy || loading) return;

    setLocked(true);
    setArticle(null);
    setValidation(null);
    setError("");
    setLoading(true);
    setReload((count) => count + 1);
  }

  return {
    article,
    validation,
    loading,
    locked,
    error,
    setArticle,
    setValidation,
    setLocked,
    setError,
    reloadFromServer,
  };
}
