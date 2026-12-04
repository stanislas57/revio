"use client";

import type { ReactNode } from "react";
import { PageBlobs } from "@/components/revio/page-blobs";
import { ShellTopNav, type ShellProfile } from "./main-nav";

/**
 * One horizontal bar at the top of the page on every size (it scrolls sideways on mobile), and the page under it:
 * white with the two soft shapes of the design, the content in a 1440 px column.
 */
export function ShellFrame({
  profile,
  headerActions,
  children,
}: {
  profile: ShellProfile;
  /** Profile, theme and sign out, in the top bar. */
  headerActions: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <PageBlobs />
      <div className="relative mx-auto flex min-h-dvh max-w-[1440px] flex-col">
        <div className="app-column flex min-w-0 flex-1 flex-col">
          <ShellTopNav profile={profile} actions={headerActions} />
          <main className="relative mx-auto w-full max-w-6xl px-4 py-4 text-left md:px-6 md:py-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
