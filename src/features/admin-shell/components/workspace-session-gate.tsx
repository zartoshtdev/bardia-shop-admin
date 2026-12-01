"use client";

import { useEffect, useState, type ReactNode } from "react";

import { clearWorkspaceNavigation } from "../shared/lib/workspace-navigation";

import { clearWorkspaceDraftSession } from "../shared/lib/workspace-draft-store";

const MARKER = "bardia:workspace:server-session:v1";

type Props = {
  workspaceId: string | null;
  children: ReactNode;
};

function clearWorkspace(): void {
  clearWorkspaceNavigation();
  clearWorkspaceDraftSession();
}

export function WorkspaceSessionGate({ workspaceId, children }: Props) {
  const [ready, setReady] = useState(false);

  // Validate the workspace identity before mounting
  // components that read local draft state.
  useEffect(() => {
    try {
      const previous = sessionStorage.getItem(MARKER);

      if (!workspaceId || previous !== workspaceId) {
        clearWorkspace();
      }

      if (workspaceId) {
        sessionStorage.setItem(MARKER, workspaceId);
      } else {
        sessionStorage.removeItem(MARKER);
      }
    } catch {
      clearWorkspace();
    }

    setReady(true);
  }, [workspaceId]);

  // Confirm auth periodically. A temporary 5xx/network
  // failure must NOT destroy saved workspace state.
  useEffect(() => {
    if (!ready) return;

    let active = true;
    let busy = false;

    async function verify() {
      if (!active || busy) return;

      busy = true;

      try {
        const response = await fetch("/api/auth/me", {
          credentials: "same-origin",
          cache: "no-store",
        });

        if (active && response.status === 401) {
          clearWorkspace();

          try {
            sessionStorage.removeItem(MARKER);
          } catch {
            // Storage may be unavailable.
          }

          window.location.replace("/login");
        }
      } catch {
        // Unknown network failure does not prove revocation.
      } finally {
        busy = false;
      }
    }

    const interval = window.setInterval(() => {
      void verify();
    }, 60_000);

    function onFocus() {
      void verify();
    }

    function onVisibility() {
      if (document.visibilityState === "visible") {
        void verify();
      }
    }

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    void verify();

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ready, workspaceId]);

  if (!ready) {
    return null;
  }

  return <>{children}</>;
}
