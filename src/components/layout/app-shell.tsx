import type { ShellProfile } from "./main-nav";
import { PlusMenu } from "./plus-menu";
import { ShellFrame } from "./shell-frame";

/** The shell of the app: the same header and bottom bar on every screen (D-73, D-94). */
export function AppShell({ profile, children }: { profile: ShellProfile; children: React.ReactNode }) {
  return (
    <ShellFrame profile={profile} actions={<PlusMenu profile={profile} />}>
      {children}
    </ShellFrame>
  );
}
