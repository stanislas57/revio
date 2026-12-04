import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** The round « retour » button of the day and month screens: back to the week (real navigation). */
export function BackToWeek({ date }: { date: string }) {
  return (
    <Link
      href={`?vue=semaine&date=${date}`}
      aria-label="Retour à la semaine"
      className="grid size-11 place-items-center rounded-full border bg-card text-foreground transition-colors outline-none hover:bg-brand-soft focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <ArrowLeft className="size-[18px]" aria-hidden />
    </Link>
  );
}
