import Link from "next/link";
import { redirect } from "next/navigation";

import { Alert } from "@/shared/ui/alert";

import { resolveOwnerAccess } from "@/features/auth/server/owner-auth-service";

export const dynamic = "force-dynamic";

export default async function Home() {
  const access = await resolveOwnerAccess();

  if (access === "authenticated") {
    redirect("/dashboard");
  }

  if (access === "unauthenticated") {
    redirect("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md space-y-5 rounded-card border border-border bg-surface p-6 shadow-card">
        <h1 className="text-xl font-bold text-ink">
          ارتباط با سرور برقرار نیست
        </h1>

        <Alert variant="warning">
          وضعیت نشست فعلاً قابل بررسی نیست.
          لطفاً دوباره تلاش کنید.
        </Alert>

        <div className="flex gap-4 text-sm">
          <a
            href="/"
            className="font-semibold text-brand hover:underline"
          >
            تلاش مجدد
          </a>

          <Link
            href="/login"
            className="text-muted hover:underline"
          >
            صفحه ورود
          </Link>
        </div>
      </div>
    </main>
  );
}
