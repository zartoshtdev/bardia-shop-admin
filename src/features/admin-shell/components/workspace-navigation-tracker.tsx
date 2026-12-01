"use client";

import { useEffect, useRef } from "react";

import { usePathname, useSearchParams } from "next/navigation";

import {
  rememberWorkspaceLocation,
  rememberWorkspaceProductEditor,
  rememberWorkspaceDetail,
  syncWorkspaceDetailNavigation,
  rememberWorkspaceActiveRoute,
} from "../shared/lib/workspace-navigation";

/**
 * Tracks approved list routes only.
 *
 * Kept separate from AdminShell so its
 * responsibility remains small.
 */
export function WorkspaceNavigationTracker() {
  const pathname = usePathname();
  const params = useSearchParams();

  const query = params.toString();

  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    syncWorkspaceDetailNavigation(previousPath.current, pathname);

    rememberWorkspaceDetail(pathname);
    rememberWorkspaceActiveRoute(pathname);

    previousPath.current = pathname;
    rememberWorkspaceLocation(pathname, query);

    rememberWorkspaceProductEditor(pathname);
  }, [pathname, query]);

  return null;
}
