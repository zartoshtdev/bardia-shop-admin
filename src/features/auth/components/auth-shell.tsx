import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
};

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 sm:px-6">
      <div className="w-full max-w-md">
        <header className="mb-8 text-center">

          <p className="mt-1 text-sm text-muted">
            سامانه اختصاصی مدیریت فروشگاه
          </p>
        </header>

        <section className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
          {children}
        </section>

        <footer className="mt-6 text-center text-xs text-muted">
          دسترسی به این سامانه مخصوص مدیر فروشگاه است.
        </footer>
      </div>
    </main>
  );
}