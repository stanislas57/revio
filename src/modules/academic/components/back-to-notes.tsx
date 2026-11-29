import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** « ← Mes notes », above the title of the sub-pages (the way back, on a small screen too). */
export function BackToNotes() {
  return (
    <Link
      href="/notes"
      className="mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm font-semibold text-brand-text outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <ArrowLeft className="size-4" aria-hidden /> Mes notes
    </Link>
  );
}
