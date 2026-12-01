"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

import type { ProductFormValues } from "../shared/lib/product-form-mapper";

import {
  readProductCreateDraft,
  saveProductCreateDraft,
  rememberWorkspaceCreateRoute,
  forgetWorkspaceCreateRoute,
} from "@/features/admin-shell/shared/lib/workspace-draft-store";

/**
 * Does not run on edit pages.
 * Server versioning remains authoritative for editing.
 */
export function useProductCreateDraft(
  editing: boolean,
  form: ProductFormValues,
  setForm: Dispatch<SetStateAction<ProductFormValues>>,
  dirty: boolean,
  setDirty: Dispatch<SetStateAction<boolean>>,
  saved: boolean,
) {
  const [ready, setReady] = useState(editing);
  const [warning, setWarning] = useState(false);

  const restoredUrls = useRef<string[]>([]);

  useEffect(() => {
    if (editing) return;

    let mounted = true;

    void readProductCreateDraft()
      .then((draft) => {
        if (!mounted) {
          draft?.images.forEach((image) => {
            if (image.kind === "local") {
              URL.revokeObjectURL(image.previewUrl);
            }
          });

          draft?.variants.forEach((variant) =>
            variant.images.forEach((image) => {
              if (image.kind === "local") {
                URL.revokeObjectURL(image.previewUrl);
              }
            }),
          );

          return;
        }

        if (!draft) {
          forgetWorkspaceCreateRoute();
        }

        if (draft) {
          rememberWorkspaceCreateRoute("/products/new");

          restoredUrls.current = [
            ...draft.images,
            ...draft.variants.flatMap((variant) => variant.images),
          ]
            .filter((image) => image.kind === "local")
            .map((image) => image.previewUrl);

          setForm(draft);
          setDirty(true);
        }

        setReady(true);
      })
      .catch(() => {
        if (mounted) {
          setWarning(true);
          setReady(true);
        }
      });

    return () => {
      mounted = false;

      restoredUrls.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      restoredUrls.current = [];
    };
  }, [editing, setForm, setDirty]);

  useEffect(() => {
    if (editing || !ready || !dirty || saved) {
      return;
    }

    let active = true;

    void saveProductCreateDraft(form).then((ok) => {
      if (!active) {
        return;
      }

      if (ok) {
        // Resume navigation is enabled only
        // after the draft was actually saved.
        rememberWorkspaceCreateRoute("/products/new");
        setWarning(false);
      } else {
        setWarning(true);
      }
    });

    return () => {
      active = false;
    };
  }, [editing, ready, form, dirty, saved]);

  return {
    draftReady: ready,
    draftWarning: warning,
  };
}
