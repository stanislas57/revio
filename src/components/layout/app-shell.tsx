import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ShellProfile } from "./main-nav";
import { PROFILE_HREF } from "./nav-items";
import { ShellFrame } from "./shell-frame";
import { ThemeToggle } from "./theme-toggle";

function SignOutButton() {
  return (
    <form action="/auth/deconnexion" method="post">
      <Button
        type="submit"
        variant="ghost"
        size="icon"
        aria-label="Se déconnecter"
        className="size-11 min-h-11"
      >
        <LogOut className="size-4" aria-hidden />
      </Button>
    </form>
  );
}

/** The avatar of the header: the profile has no entry in the menu, this is the way to it on a small screen. */
function ProfileLink({ profile }: { profile: ShellProfile }) {
  return (
    <Link
      href={PROFILE_HREF}
      aria-label={`Mon profil : ${profile.name}`}
      className="grid size-11 place-items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand-soft-foreground"
      >
        <UserRound className="size-5" />
      </span>
    </Link>
  );
}

/** Responsive shell of the charter: the navigation is a horizontal bar at the top. The page sits on Cloud White. */
export function AppShell({ profile, children }: { profile: ShellProfile; children: React.ReactNode }) {
  return (
    <ShellFrame
      profile={profile}
      headerActions={
        <>
          <ProfileLink profile={profile} />
          <ThemeToggle />
          <SignOutButton />
        </>
      }
    >
      {children}
    </ShellFrame>
  );
}
