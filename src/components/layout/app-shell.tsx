import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ShellProfile } from "./main-nav";
import { PROFILE_HREF } from "./nav-items";
import { ShellFrame } from "./shell-frame";
import { ThemeToggle } from "./theme-toggle";

function SignOutButton({ compact = false }: { compact?: boolean }) {
  return (
    <form action="/auth/deconnexion" method="post">
      <Button
        type="submit"
        variant="ghost"
        size={compact ? "icon" : "sm"}
        aria-label="Se déconnecter"
        className={cn("min-h-11", compact && "size-11")}
      >
        <LogOut className="size-4" aria-hidden />
        {!compact && "Se déconnecter"}
      </Button>
    </form>
  );
}

/** The avatar of the headers: the profile has no entry in the menu, this is the way to it on a small screen. */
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

/** The shell of the app: the same header and bottom bar on every screen (D-72). The page sits on Cloud White. */
export function AppShell({ profile, children }: { profile: ShellProfile; children: React.ReactNode }) {
  return (
    <ShellFrame
      profile={profile}
      actions={
        <>
          <ProfileLink profile={profile} />
          <ThemeToggle />
          <SignOutButton compact />
        </>
      }
    >
      {children}
    </ShellFrame>
  );
}
