import Link from "next/link";
import { cn } from "@/lib/utils";
import { addDays, eachDay, formatMonth, formatWeekdayShort } from "../domain/dates";
import type { AgendaItem } from "../domain/types";
import { chipRadius } from "./organic";

/**
 * The seven days of the week around the chosen day (Monday first), as in the design: a lavender chip each (blush
 * for the weekend and for a day with a test, written « DS »), the chosen one Deep Violet, a violet dot for a day with
 * something planned, a magenta dot for today.
 */
export function DayStrip({
  date,
  today,
  weekFrom,
  byDay,
}: {
  date: string;
  today: string;
  weekFrom: string;
  byDay: Map<string, AgendaItem[]>;
}) {
  return (
    <nav aria-label="Jours de la semaine">
      <ul className="grid grid-cols-7 gap-1.5">
        {eachDay(weekFrom, addDays(weekFrom, 6)).map((d, i) => {
          const items = byDay.get(d) ?? [];
          const selected = d === date;
          const exam = items.some((x) => x.kind === "exam");
          const weekend = i >= 5;
          return (
            <li key={d}>
              <Link
                href={`?vue=jour&date=${d}`}
                aria-current={selected ? "date" : undefined}
                style={chipRadius(i)}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-0.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  selected
                    ? "bg-revio-deep text-white shadow-[0_8px_18px_rgba(26,16,48,0.25)]"
                    : exam || weekend
                      ? "bg-revio-social-soft text-foreground"
                      : items.length === 0
                        ? "border bg-card text-foreground"
                        : "bg-brand-soft text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "text-[11px]",
                    selected ? "text-revio-deep-text" : "text-revio-text-readable",
                  )}
                >
                  {formatWeekdayShort(d).replace(".", "").slice(0, 1).toUpperCase()}
                </span>
                <strong aria-hidden className="font-heading text-[17px] font-bold">
                  {Number(d.slice(8))}
                </strong>
                <span
                  aria-hidden
                  className="flex h-[9px] items-center justify-center text-[9px] font-bold text-revio-social-text"
                >
                  {exam ? (
                    "DS"
                  ) : d === today ? (
                    <span className="size-[5px] rounded-full bg-revio-social" />
                  ) : items.length > 0 ? (
                    <span className="size-[5px] rounded-full bg-primary" />
                  ) : null}
                </span>
                <span className="sr-only">
                  {`${formatWeekdayShort(d)} ${Number(d.slice(8))} ${formatMonth(d)}${d === today ? ", aujourd'hui" : ""}, ${items.length} élément${items.length > 1 ? "s" : ""}${exam ? ", dont un contrôle" : ""}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
