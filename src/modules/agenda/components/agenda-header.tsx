import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatLongDate, formatWeekRange } from "../domain/dates";
import { shiftDate } from "../domain/range";
import { VIEWS, type View } from "../domain/types";
import { BackToWeek } from "./back-to-week";

const VIEW_LABEL: Record<View, string> = { jour: "Jour", semaine: "Semaine", mois: "Mois" };

const circle =
  "grid size-11 place-items-center rounded-full border bg-card text-foreground outline-none transition-colors hover:bg-brand-soft focus-visible:ring-[3px] focus-visible:ring-ring/50";

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

/** "Vendredi 27" for the day view: the weekday and the day number, as in the design. */
function dayTitle(date: string): string {
  const long = formatLongDate(date); // "vendredi 27 novembre 2026"
  const [weekday, day] = long.split(" ");
  return `${weekday!.charAt(0).toUpperCase()}${weekday!.slice(1)} ${day}`;
}

/**
 * The header of the timetable, as in the design: the period or the counts above, the title with its wave, the
 * Jour / Semaine / Mois switch (the current one Deep Violet), previous / today / next, and « Planifier une révision »
 * (it leads to the add form below).
 */
export function AgendaHeader({
  view,
  date,
  today,
  from,
  to,
  counts,
}: {
  view: View;
  date: string;
  today: string;
  from: string;
  to: string;
  /** What the shown day holds, for the line above its title. */
  counts: { classes: number; studies: number; slots: number };
}) {
  const href = (v: View, d: string) => `?vue=${v}&date=${d}`;
  const month = formatLongDate(date).split(" ").slice(2);
  const eyebrow =
    view === "semaine"
      ? `Semaine du ${formatWeekRange(from, to)}`
      : view === "jour"
        ? [
            plural(counts.classes, "cours", "cours"),
            plural(counts.studies, "révision", "révisions"),
            plural(counts.slots, "créneau suggéré", "créneaux suggérés"),
          ].join(" · ")
        : undefined;
  const title =
    view === "semaine" ? (
      "Emploi du temps"
    ) : view === "jour" ? (
      dayTitle(date)
    ) : (
      <>
        <span className="first-letter:uppercase">{month[0]}</span>{" "}
        <span className="font-medium text-revio-text-secondary">{month[1]}</span>
      </>
    );

  return (
    <PageHeader
      title={title}
      description={eyebrow}
      actions={
        <>
          {/* On a phone the order is: the Jour / Semaine / Mois choice, then « Planifier une révision » and
              « Aujourd'hui », then the arrows (CSS order; the DOM keeps the desktop order). */}
          <div className="flex items-center gap-2.5 max-sm:order-1 max-sm:w-full">
            {view !== "semaine" && <BackToWeek date={date} />}
            <div
              role="group"
              aria-label="Affichage"
              className="flex [border-radius:26px_20px_24px_22px] bg-brand-soft p-1 max-sm:grow"
            >
              {VIEWS.map((v) => (
                <Link
                  key={v}
                  href={href(v, date)}
                  aria-current={v === view ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:flex-1 max-sm:justify-center max-sm:px-2",
                    v === view
                      ? "[border-radius:22px_16px_20px_18px/18px_22px_16px_20px] bg-revio-deep text-white"
                      : "rounded-full text-revio-text-readable hover:bg-card/60",
                  )}
                >
                  {VIEW_LABEL[v]}
                </Link>
              ))}
            </div>
          </div>
          <nav aria-label="Navigation de l'agenda" className="contents">
            <Link
              href={href(view, shiftDate(view, date, -1))}
              aria-label="Période précédente"
              className={cn(circle, "max-sm:order-4")}
            >
              <ChevronLeft className="size-[18px]" aria-hidden />
            </Link>
            <Link
              href={href(view, today)}
              className="flex min-h-11 items-center rounded-full border bg-card px-4 text-sm font-semibold outline-none hover:bg-brand-soft focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:order-3"
            >
              Aujourd&apos;hui
            </Link>
            <Link
              href={href(view, shiftDate(view, date, 1))}
              aria-label="Période suivante"
              className={cn(circle, "max-sm:order-5")}
            >
              <ChevronRight className="size-[18px]" aria-hidden />
            </Link>
          </nav>
          <Button asChild className="max-sm:order-2 max-sm:flex-1">
            <Link href="#ajouter">
              <Plus strokeWidth={2.4} aria-hidden /> Planifier une révision
            </Link>
          </Button>
        </>
      }
    />
  );
}
