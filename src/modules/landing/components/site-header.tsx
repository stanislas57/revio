import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SIGNUP_PATH } from "@/lib/routes";
import { RevioLogo } from "@/components/revio/logo";
import { MotionToggle } from "./motion";

const NAV = [
  { href: "#notes", label: "Moyenne et notes" },
  { href: "#piliers", label: "Et aussi" },
  { href: "#faq", label: "FAQ" },
];

const focusRing = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** Glass header in the app's colours (D-106): the sections, the pause of the animations, then the account links. */
export function SiteHeader() {
  return (
    <header className="landing-header sticky top-0 z-40 border-b border-revio-lilac-line/60 backdrop-blur-xl dark:border-white/10">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-3 px-4 md:h-16">
        <Link
          href="/"
          className={`landing-wiggle-hover -mx-1 inline-flex min-h-11 items-center rounded-xl px-1 ${focusRing}`}
        >
          <span className="landing-wiggle-target inline-block">
            <RevioLogo className="text-[1.75rem]" />
          </span>
        </Link>
        <nav
          aria-label="Sections de la page"
          className="order-last flex w-full items-center justify-center gap-1 pb-2 md:order-none md:ml-4 md:w-auto md:pb-0"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`group relative inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-revio-text-readable hover:bg-revio-primary-light hover:text-revio-primary-hover dark:text-[#bfe3d7] dark:hover:bg-white/10 dark:hover:text-white ${focusRing}`}
            >
              {item.label}
              <span
                aria-hidden
                className="absolute inset-x-3 bottom-2 h-0.5 origin-left scale-x-0 rounded-full bg-[linear-gradient(90deg,#137c58,#7fd6b5)] transition-transform duration-300 group-hover:scale-x-100 motion-reduce:transition-none"
              />
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <MotionToggle />
          <Link
            href="/connexion"
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-revio-primary-hover hover:bg-revio-primary-light dark:text-white dark:hover:bg-white/10 ${focusRing}`}
          >
            Se connecter
          </Link>
          <Link
            href={SIGNUP_PATH}
            className={`landing-shine relative inline-flex min-h-11 items-center gap-1 overflow-hidden rounded-full bg-revio-lime px-4 font-heading text-sm font-bold text-revio-midnight shadow-[0_8px_20px_-8px_rgb(155_209_15/0.9)] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none ${focusRing}`}
          >
            Accès bêta <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  );
}
