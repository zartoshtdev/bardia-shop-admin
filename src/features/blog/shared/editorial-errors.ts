import { ApiError } from "@/shared/lib/api/api-error";

import { ui } from "./ui-copy";

export function editorialError(error: unknown, operation: "read" | "write"): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return ui.sessionExpired;
    }

    if (error.code === "VERSION_CONFLICT") {
      return ui.versionConflict;
    }

    if (error.status === 409) {
      return ui.conflict;
    }

    if (error.status === 429) {
      return ui.tooMany;
    }

    if (error.status === 400) {
      return ui.invalidInput;
    }

    if (
      operation === "write" &&
      ["NETWORK_ERROR", "TIMEOUT", "ABORTED"].includes(error.code ?? "")
    ) {
      return ui.uncertainSave;
    }
  }

  return operation === "read" ? ui.readError : ui.writeError;
}
