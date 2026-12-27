import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/revio/brand-mark";
import { HOME_PATH } from "@/lib/routes";
import { PageBlobs } from "@/components/revio/page-blobs";
import { ShellDock, type ShellProfile } from "./main-nav";

/**
 * One layout on every screen (D-73): a light header (the logo, then the avatar, the theme and sign out) and the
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
        <header className="flex h-16 items-center justify-between px-4 md:px-6">
          <Link
            href={HOME_PATH}
            className="-mx-1 flex min-h-11 items-center rounded-2xl px-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <BrandMark />
          </Link>
          <div className="flex items-center gap-1">{actions}</div>
        </header>
        <main className="relative w-full px-4 pt-2 pb-4 text-left md:px-6">{children}</main>
      </div>

      <div className="fixed inset-x-4 bottom-5 z-40 mx-auto max-w-[560px] pb-[env(safe-area-inset-bottom)]">
        <ShellDock unread={profile.unread} />
      </div>
    </div>
  );
}
