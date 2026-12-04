import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LEGAL_PAGES } from "../domain/publisher";

/** The legal pages as rows of the settings. Not a second navigation landmark: the footer is already one. */
export function LegalSettingsLinks() {
  return (
    <ul className="space-y-2">
      {LEGAL_PAGES.map((page) => (
        <li key={page.href}>
          <Link
            href={page.href}
            className="flex min-h-12 items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {page.label}
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
