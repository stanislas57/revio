"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/revio/brand-mark";
import { PageBlobs } from "@/components/revio/page-blobs";
import { cn } from "@/lib/utils";
import type { NowItem } from "@/modules/agenda/domain/types";
import { ShellDock, ShellSidebar, ShellTopNav, type ShellProfile } from "./main-nav";
import { useNavLayout } from "./nav-layout-provider";

/**
 * Places the navigation according to the chosen layout. "sidebar": the white sidebar from 768 px, and under it a
 * header with the logo plus the bottom bar. "top": one horizontal bar at the top of the page on every size (it
 * scrolls sideways on mobile), no sidebar and no bottom bar. The page content is the same in both.
 */
export function ShellFrame({
  profile,
  sidebarFooter,
  headerActions,
  mobileActions,
  nowItem,
  children,
}: {
  profile: ShellProfile;
  /** Below the profile card of the sidebar (sign out, theme). */
  sidebarFooter: ReactNode;
  /** Sign out and theme in the top bar. */
  headerActions: ReactNode;
  /** Same actions, compact, in the small header of the sidebar layout on mobile. */
  mobileActions: ReactNode;
  /** The event in progress, for the sidebar card. */
  nowItem?: NowItem | null;
  children: ReactNode;
}) {
  const { layout } = useNavLayout();
  const top = layout === "top";

  // One tree for both layouts: the page (`children`) keeps its position, so switching the layout never remounts
  // it (the switcher keeps its state and the page does not reload its data). The page is white with the two
  // soft shapes of the design; the content sits in a 1440 px column with 24 px around it.
  return (
    <div className="relative min-h-dvh overflow-x-clip" data-nav-layout={layout}>
      <PageBlobs />
      <div className="relative mx-auto flex min-h-dvh max-w-[1440px] flex-col md:flex-row md:gap-6">
        {!top && (
          <div className="hidden shrink-0 md:block md:py-6 md:pl-6">
            <div className="sticky top-6">
              <ShellSidebar profile={profile} footer={sidebarFooter} nowItem={nowItem} />
            </div>
          </div>
        )}

        <div className="app-column flex min-w-0 flex-1 flex-col">
          {top ? (
            <ShellTopNav profile={profile} actions={headerActions} levelName={profile.subtitle} />
          ) : (
            <header className="flex h-16 items-center justify-between px-4 md:hidden">
              <Link
                href="/accueil"
                className="-mx-1 flex min-h-11 items-center rounded-2xl px-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <BrandMark />
              </Link>
              <div className="flex items-center gap-1">{mobileActions}</div>
            </header>
          )}
          <main
            className={cn(
              "relative mx-auto w-full max-w-6xl px-4 py-4 text-left md:px-6 md:py-6",
              !top && "pb-32 md:pb-6",
            )}
          >
            {children}
          </main>
        </div>
      </div>

      {!top && (
        <div className="fixed inset-x-4 bottom-5 z-40 pb-[env(safe-area-inset-bottom)] md:hidden">
          <ShellDock />
        </div>
      )}
    </div>
  );
}
