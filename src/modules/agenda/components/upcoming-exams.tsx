import { daysBetween, formatLongDate } from "../domain/dates";
import { formatHours } from "@/modules/academic/domain/format";
import { countdownLabel } from "../domain/timetable";
import type { ExamItem } from "../domain/types";
import { blobRadius, cardRadius } from "./organic";

const month = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });

/** « À venir » under the month, as in the design: the next tests with a date blob and a countdown. Only real exams. */
export function UpcomingExams({ exams, today }: { exams: ExamItem[]; today: string }) {
  return (
    <section aria-labelledby="a-venir" className="space-y-3">
      <h2 id="a-venir" className="font-heading text-lg font-bold">
        À venir
      </h2>
      {exams.length === 0 ? (
        <p className="text-sm text-revio-text-readable">Aucun contrôle à venir.</p>
      ) : (
        <ul className="space-y-2.5">
          {exams.map((e, i) => {
            const gap = daysBetween(today, e.examOn);
            const hours = formatHours(e.startTime, e.endTime);
            return (
              <li
                key={e.id}
                style={cardRadius(i + 2)}
                className="flex items-center gap-3 border bg-card py-2 pr-3 pl-2 text-left"
              >
                <span
                  aria-hidden
                  style={blobRadius(i)}
                  className="grid size-11 shrink-0 place-items-center bg-[image:var(--revio-exam-gradient)] text-white"
                >
                  <span className="text-center font-heading text-base leading-none font-bold">
                    {Number(e.examOn.slice(8))}
                    <span className="block text-[10px] font-semibold">
                      {month.format(new Date(`${e.examOn}T00:00:00Z`))}
                    </span>
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-heading text-sm font-bold">{e.title}</span>
                  <span className="block text-xs text-revio-text-readable first-letter:uppercase">
                    {formatLongDate(e.examOn)}
                    {hours ? ` · ${hours}` : ""}
                  </span>
                </span>
                <span className="shrink-0 rounded-pill bg-brand-soft px-3 py-1 text-xs font-bold text-brand-soft-foreground">
                  {countdownLabel(gap)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
