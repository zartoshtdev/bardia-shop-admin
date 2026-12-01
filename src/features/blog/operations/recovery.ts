"use client";

import { z } from "zod";

import { generationRequest, jobId, type GenerationInput } from "./contracts";

export const RECOVERY_PREFIX = "bardia.blog.job.v1:";

const day = 24 * 60 * 60 * 1000;

const recoverySchema = z.strictObject({
  key: jobId,
  snapshot: generationRequest,
  jobId: jobId.nullable(),
  createdAt: z.number().int().nonnegative(),
});

export type Recovery = z.infer<typeof recoverySchema>;

export function storageKey(scope: string) {
  if (!/^[a-f0-9]{24}$/.test(scope)) {
    throw new TypeError("Invalid recovery scope");
  }

  return RECOVERY_PREFIX + scope;
}

export function beginRecovery(snapshot: GenerationInput, now = Date.now()): Recovery {
  return {
    key: crypto.randomUUID(),
    snapshot: generationRequest.parse(snapshot),
    jobId: null,
    createdAt: now,
  };
}

export function loadRecovery(
  scope: string,
  storage: Storage = sessionStorage,
  now = Date.now(),
): Recovery | null {
  const key = storageKey(scope);
  const value = storage.getItem(key);

  if (!value) {
    return null;
  }

  try {
    const parsed = recoverySchema.parse(JSON.parse(value) as unknown);

    if (parsed.createdAt > now || now - parsed.createdAt > day) {
      storage.removeItem(key);
      return null;
    }

    return parsed;
  } catch {
    storage.removeItem(key);
    return null;
  }
}

export function saveRecovery(scope: string, item: Recovery, storage: Storage = sessionStorage) {
  storage.setItem(storageKey(scope), JSON.stringify(recoverySchema.parse(item)));
}

export function clearRecovery(scope: string, storage: Storage = sessionStorage) {
  storage.removeItem(storageKey(scope));
}

export function clearAllBlogRecoveries(storage: Storage = sessionStorage) {
  for (let i = storage.length - 1; i >= 0; i--) {
    const key = storage.key(i);

    if (key?.startsWith(RECOVERY_PREFIX)) {
      storage.removeItem(key);
    }
  }
}
