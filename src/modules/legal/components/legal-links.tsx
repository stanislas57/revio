import Link from "next/link";
import { cn } from "@/lib/utils";
import { LEGAL_PAGES } from "../domain/publisher";

export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Informations légales" className={cn("flex flex-wrap gap-x-4", className)}>
      {LEGAL_PAGES.map((page) => (
        <Link
          key={page.href}
          href={page.href}
          className="inline-flex min-h-11 items-center rounded-md text-sm text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {page.label}
        </Link>
      ))}
    </nav>
  );
}
