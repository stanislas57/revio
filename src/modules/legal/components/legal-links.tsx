import Link from "next/link";
import { LEGAL_PAGES } from "../domain/publisher";

/**
 * The legal links, in small print at the bottom of every page (rendered once, by the root layout).
 * `legal-footer` lets globals.css keep it clear of the bottom bar of the app on a phone.
 */
export function LegalFooter() {
  return (
    <footer className="legal-footer relative z-10 px-4 py-2">
      <nav aria-label="Informations légales" className="flex flex-wrap justify-center gap-x-4">
        {LEGAL_PAGES.map((page) => (
          <Link
            key={page.href}
            href={page.href}
            className="inline-flex min-h-11 items-center rounded-md text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {page.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
