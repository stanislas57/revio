"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Reads the page again when the person comes back to the tab (D-104): an exam changed in another tab, or on another
 * device, then shows in the priorities of Réviser (D-118) without a manual reload. Renders nothing.
 */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);
  return null;
}
