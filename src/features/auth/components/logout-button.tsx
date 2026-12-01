"use client";

import { useRouter } from "next/navigation";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { clearWorkspaceNavigation } from "@/features/admin-shell/shared/lib/workspace-navigation";
import { clearWorkspaceDraftSession } from "@/features/admin-shell/shared/lib/workspace-draft-store";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { useOwnerLogout } from "../hooks/use-owner-auth";

import { getOwnerAuthErrorMessage } from "../shared/lib/auth-error-message";

export function OwnerLogoutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const logout = useOwnerLogout();

  async function handleLogout() {
    try {
      const result = await logout.mutateAsync();

      queryClient.clear();
      clearWorkspaceNavigation();
      clearWorkspaceDraftSession();

      // Clear only blog AI recovery state on confirmed local logout.
      try {
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const key = sessionStorage.key(i);
          if (key?.startsWith("bardia.blog.job.v1:")) sessionStorage.removeItem(key);
        }
      } catch {
        /* Private browsing may block storage. */
      }

      if (result.server_revocation_confirmed === false) {
        toast.warning("از این مرورگر خارج شدید، اما ابطال نشست در سرور تأیید نشد.");
      } else {
        toast.success("از حساب خارج شدید.");
      }

      router.replace("/login");
      router.refresh();
    } catch {
      // A browser network failure does not prove
      // the local cookie or backend session was cleared.
    }
  }

  return (
    <div className="space-y-3">
      {logout.error && (
        <Alert variant="danger">{getOwnerAuthErrorMessage(logout.error, "logout")}</Alert>
      )}

      <Button type="button" variant="secondary" loading={logout.isPending} onClick={handleLogout}>
        خروج از حساب
      </Button>
    </div>
  );
}
