import type { ReactNode } from "react";
import Link from "next/link";
import { RevioSymbol } from "@/components/revio/symbol";
import { HOME_PATH } from "@/lib/routes";
import { PageBlobs } from "@/components/revio/page-blobs";
import { ShellDock, type ShellProfile } from "./main-nav";

/**
 * One layout on every screen (D-73, D-94): a light header (the « R » ring on the left, « TOI » and its menu on the
 * right; the page title of `PageHeader` slides in between, on the same line) and the
 * bottom bar, floating, centred and at most 560 px wide. No sidebar and no bar at the top. The page sits in a 1152 px
 * column. The room that keeps the bar from hiding the end is under the legal footer, last on the page
 * (globals.css).
 */
export function ShellFrame({
  profile,
  actions,
  children,
}: {
  profile: ShellProfile;
  /** The avatar, the theme and sign out, on the right of the header. */
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <div data-app-shell className="app-column relative min-h-dvh overflow-x-clip">
      <PageBlobs />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl min-w-0 flex-col">
        <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-16 items-center justify-between px-4 md:px-6">
          <Link
            href={HOME_PATH}
            aria-label="Revio : mes notes"
            className="pointer-events-auto block size-10 outline-none focus-visible:ring-4 focus-visible:ring-ring/50 dark:ring-1 dark:ring-white/20"
          >
            <RevioSymbol className="size-10" />
          </Link>
          <div className="pointer-events-auto flex items-center gap-1">{actions}</div>
        </header>
        <main className="relative w-full px-4 pt-16 pb-[calc(7rem+env(safe-area-inset-bottom))] text-left md:px-6">
          {children}
        </main>
      </div>

      <div className="fixed inset-x-4 bottom-5 z-40 mx-auto max-w-[560px] pb-[env(safe-area-inset-bottom)]">
        <ShellDock unread={profile.unread} />
      </div>
    </div>
  );
}
