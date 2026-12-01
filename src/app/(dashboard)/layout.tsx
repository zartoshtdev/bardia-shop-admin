import type { ReactNode } from "react";

import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/features/admin-shell/components/admin-shell";
import { WorkspaceSessionGate } from "@/features/admin-shell/components/workspace-session-gate";
import { readAdminWorkspaceId } from "@/server/session/admin-session";

import { resolveOwnerAccess } from "@/features/auth/server/owner-auth-service";

import { Alert } from "@/shared/ui/alert";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const access = await resolveOwnerAccess();

  if (access === "unauthenticated") {
    redirect("/login");
  }

  if (access === "unavailable") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-lg space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h1 className="text-xl font-bold text-ink">بررسی نشست امکان‌پذیر نیست</h1>

          <Alert variant="warning">
            ارتباط با سرور برقرار نشد. برای حفظ امنیت، محتوای مدیریتی تا زمان تأیید نشست نمایش داده
            نمی‌شود.
          </Alert>

          <div className="flex flex-wrap gap-4 text-sm">
            <a href="/dashboard" className="font-semibold text-brand hover:underline">
              تلاش مجدد
            </a>

            <Link href="/login" className="text-muted hover:underline">
              صفحه ورود
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const workspaceId = await readAdminWorkspaceId();

  return (
    <WorkspaceSessionGate workspaceId={workspaceId}>
      <AdminShell>{children}</AdminShell>
    </WorkspaceSessionGate>
  );
}
