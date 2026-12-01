import { Suspense } from "react";

import {
  AuditHistoryPanel,
} from "@/features/audit/components/audit-history-panel";

export default function AuditPage() {
  return (
    <Suspense
      fallback={
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <p
            role="status"
            className="text-sm text-muted"
          >
            در حال آماده‌سازی صفحه تاریخچه فعالیت‌ها...
          </p>
        </section>
      }
    >
      <AuditHistoryPanel />
    </Suspense>
  );
}