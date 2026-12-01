import type {
  Snapshot,
} from "./mock-contracts";

export const uiCalls = (
  snapshot: Snapshot,

  method: string,

  prefix: string,
) =>
  snapshot.calls.filter(
    (call) =>
      call.method ===
        method &&
      call.path.startsWith(
        prefix,
      ),
  );
