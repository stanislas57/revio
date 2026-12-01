import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SIGNUP_PATH } from "@/lib/routes";
import { RevioLogo } from "@/components/revio/logo";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "#notes", label: "Moyenne et notes" },
  { href: "#piliers", label: "Et aussi" },
  { href: "#faq", label: "FAQ" },
];

const focusRing = "rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function SiteHeader() {
  return (
    <header className="landing-header sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center gap-x-4 px-4 md:h-14">
        <Link href="/" className={`-mx-1 inline-flex min-h-11 items-center px-1 ${focusRing}`}>
          <RevioLogo className="text-[1.75rem]" />
        </Link>
        <nav
          aria-label="Sections de la page"
          className="order-last flex w-full items-center justify-center gap-1 md:order-none md:ml-4 md:w-auto"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`inline-flex min-h-11 items-center px-3 text-sm text-muted-foreground hover:text-foreground ${focusRing}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/connexion">Se connecter</Link>
          </Button>
          <Button asChild size="sm">
            <Link href={SIGNUP_PATH}>
              Accès bêta <ArrowUpRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
