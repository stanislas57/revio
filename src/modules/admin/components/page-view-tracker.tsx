"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { isTrackable, normalizeTrackedPath } from "../domain/page-path";

/**
 * Records one view per page shown, for the founders' audience figures (/admin/audience). It sends only the
 * page path (identifiers hidden); the database ties it to the account when someone is signed in. No cookie,
 * no visitor identifier, no third-party service. A failure is ignored: it never disturbs the page.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || !getPublicEnv()) return;
    const path = normalizeTrackedPath(pathname);
    if (!path || !isTrackable(path)) return;
    createClient()
      .rpc("track_page_view", { p_path: path })
      .then(
        () => undefined,
        () => undefined,
      );
  }, [pathname]);
  return null;
}
