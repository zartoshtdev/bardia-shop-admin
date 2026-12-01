import type {
  AuditOverviewEvent,
} from "../../schemas/audit-overview-schema";

import {
  fieldLabels,
} from "./audit-labels";

/*
 * ==================================================
 * 08. OBJECT HELPER
 * ==================================================
 */

export function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

/*
 * ==================================================
 * 11. OPERATION IDENTIFIER
 * ==================================================
 */

export function getOperationIdentifier(
  event: AuditOverviewEvent,
): string | null {
  const snapshots = [
    event.after_value,
    event.before_value,
  ];

  for (const snapshot of snapshots) {
    if (!isRecord(snapshot)) {
      continue;
    }

    const candidate =
      snapshot.operation_id ??
      snapshot.operationId;

    if (
      typeof candidate === "string" &&
      candidate.trim().length > 0
    ) {
      return candidate.trim();
    }

    if (
      typeof candidate === "number" &&
      Number.isFinite(candidate)
    ) {
      return String(candidate);
    }
  }

  return null;
}

/*
 * ==================================================
 * 13. CHANGED FIELDS
 * ==================================================
 */

export function getChangedFields(
  before: unknown,
  after: unknown,
): string[] {
  if (!isRecord(before) || !isRecord(after)) {
    return [];
  }

  return Object.keys(fieldLabels).filter((field) => {
    const beforeExists =
      Object.prototype.hasOwnProperty.call(
        before,
        field,
      );

    const afterExists =
      Object.prototype.hasOwnProperty.call(
        after,
        field,
      );

    if (!beforeExists || !afterExists) {
      return false;
    }

    return (
      JSON.stringify(before[field]) !==
      JSON.stringify(after[field])
    );
  });
}
