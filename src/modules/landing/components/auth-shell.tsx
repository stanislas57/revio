import Link from "next/link";
import type { ReactNode } from "react";
import { RevioLogo } from "@/components/revio/logo";
import { AuthShowcase } from "./auth-showcase";
import { LandingSky, MotionToggle } from "./motion";
import "../landing.css";

/**
 * The frame of the sign-in pages (connexion, mot de passe oublié, nouveau mot de passe) in the app's look (D-106):
 * the moving sky of the landing, the logo, the pause of the animations, a colourful showcase next to the form on a
 * large screen (under it on a phone).
 */
export function AuthShell({ children, showcase = true }: { children: ReactNode; showcase?: boolean }) {
  return (
    <div className="landing-root relative isolate flex min-h-dvh flex-col">
      <LandingSky className="-z-10" />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
        <Link
          href="/"
          className="landing-wiggle-hover inline-flex min-h-11 items-center rounded-xl px-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="landing-wiggle-target inline-block">
            <RevioLogo className="text-[1.9rem]" />
          </span>
        </Link>
        <MotionToggle />
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 pb-10 lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col items-center gap-5 lg:order-2">{children}</div>
        {showcase && <AuthShowcase />}
      </main>
    </div>
  );
}
