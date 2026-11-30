"use client";

import { useState, useTransition } from "react";
import { Check, Pencil, Repeat, Trash2, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { canCheck, checkKey } from "../domain/checks";
import { formatLongDate } from "../domain/dates";
import { displayTitle } from "../domain/display";
import { durationMinutes, formatDuration, itemState, lunchBreak, progress } from "../domain/timetable";
import { KIND_LABELS, PLAN_STATUS_LABELS, type AgendaItem, type CalendarEvent } from "../domain/types";
import { deleteEvent, setEventCheck } from "../server/actions";
import { setPlanStatus } from "@/modules/planning/server/actions";
import { cardClass, colorOf, subTextClass, tintOf } from "./kind-style";
import { cardRadius } from "./organic";
import { EventForm } from "./event-form";

type Props = {
  date: string;
  today: string;
  /** Minutes since midnight in the user's time zone (the page's snapshot), to show what is done and in progress. */
  nowMinutes: number;
  items: AgendaItem[];
  conflicts: Set<string>;
  events: Map<string, CalendarEvent>;
  subjects: { id: string; name: string; color?: string | null }[];
  /** The validated occurrences (`checkKey`). */
  checks: ReadonlySet<string>;
};

/** The cards of the design are shifted a little, one after the other, so the timeline does not look ruled. */
const STAGGER = [10, 4, 8];

/** The dot of the timeline: a check when done, a ringed magenta dot when in progress, a hollow one for what is to come. */
function Node({ state, checked }: { state: "past" | "current" | "future"; checked: boolean }) {
  if (checked) {
    return (
      <span
        aria-hidden
        className="grid size-[18px] place-items-center rounded-full bg-revio-lime text-revio-midnight"
      >
        <Check className="size-3" strokeWidth={3.5} />
      </span>
    );
  }
  if (state === "past") {
    return (
      <span aria-hidden className="grid size-3.5 place-items-center rounded-full bg-primary text-white">
        <Check className="size-2.5" strokeWidth={3} />
      </span>
    );
  }
  if (state === "current") {
    return (
      <span
        aria-hidden
        className="size-[18px] rounded-full bg-revio-social shadow-[0_0_0_6px_rgba(225,29,143,0.2)]"
      />
    );
  }
  return <span aria-hidden className="size-3.5 rounded-full border-[3px] border-primary bg-card" />;
}

/**
 * One day of the agenda as a vertical timeline as in the design: the start time on the left, a line with a dot
 * (done, in progress, to come), the cards shifted a little, the lunch break written between two cards, and, for
 * an event, the buttons to accept, lock, edit or delete it (tests are managed on Accueil).
 */
export function AgendaDay({ date, today, nowMinutes, items, conflicts, events, subjects, checks }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  const lunch = lunchBreak(items);

  function changeStatus(id: string, status: "accepted" | "locked") {
    start(async () => {
      const res = await setPlanStatus(id, status);
      setMessage(res.ok ? null : res.error.message);
    });
  }

  return (
    <section aria-label={formatLongDate(date)} className="space-y-3">
      <h2 className="font-heading text-xl font-bold first-letter:uppercase">
        {formatLongDate(date)}
        {date === today && (
          <Badge variant="secondary" className="ml-2 align-middle normal-case">
            Aujourd&apos;hui
          </Badge>
        )}
      </h2>
      {items.length === 0 ? (
        <p className="[border-radius:28px_22px_30px_24px/24px_30px_22px_28px] border border-dashed p-6 text-sm text-revio-text-readable">
          Rien de prévu.
        </p>
      ) : (
        <ul className="relative space-y-2.5 before:absolute before:top-4 before:bottom-4 before:left-[53px] before:w-0.5 before:rounded-full before:bg-revio-lilac-line">
          {items.map((item, index) => {
            const event = item.source === "event" ? events.get(item.id) : undefined;
            if (event && editing === item.key) {
              return (
                <li
                  key={item.key}
                  className="relative [border-radius:26px_20px_28px_22px/22px_28px_20px_26px] border bg-card p-4 text-left"
                >
                  <EventForm
                    subjects={subjects}
                    event={event}
                    defaultDate={item.date}
                    today={today}
                    onDone={() => setEditing(null)}
                  />
                </li>
              );
            }
            const state = itemState(item, today, nowMinutes);
            const timed = item.startTime !== null && item.endTime !== null;
            const now =
              state === "current" && timed
                ? progress({ startTime: item.startTime!, endTime: item.endTime! }, nowMinutes)
                : null;
            const checkable = canCheck(item, today, nowMinutes);
            const checked = checkable && checks.has(checkKey(item.id, item.date));
            const place = item.location ?? (item.subjectId ? names.get(item.subjectId) : undefined);
            return (
              <li key={item.key} className="relative space-y-2.5">
                <div className="grid grid-cols-[38px_30px_minmax(0,1fr)] items-start gap-x-2">
                  <span className="pt-4 text-right text-[11px] text-revio-text-secondary tabular-nums">
                    {item.startTime ?? ""}
                  </span>
                  <span className="relative z-10 grid justify-items-center pt-[18px]">
                    <Node state={state} checked={checked} />
                  </span>
                  <div
                    style={{ ...cardRadius(index), marginLeft: STAGGER[index % STAGGER.length] }}
                    className={cn(
                      "min-w-0 space-y-2 text-left text-sm",
                      now ? "px-4 py-3.5" : "px-3.5 py-3",
                      now
                        ? "bg-card text-foreground shadow-[0_0_0_2px_var(--revio-social),0_10px_22px_rgba(225,29,143,0.16)]"
                        : cardClass(
                            item.kind,
                            tintOf(item.subjectId, subjects),
                            colorOf(item.subjectId, subjects),
                          ),
                    )}
                  >
                    <div className="space-y-0.5">
                      <p
                        className={cn(
                          "flex flex-wrap items-center gap-x-2 text-[11px] font-semibold tabular-nums",
                          now ? "text-revio-social-text" : subTextClass(item.kind),
                        )}
                      >
                        {now && <span className="uppercase">En cours ·</span>}
                        <span>
                          {timed
                            ? `${item.startTime} – ${item.endTime} · ${formatDuration(durationMinutes(item))}`
                            : "Journée"}
                        </span>
                      </p>
                      <p className="font-heading text-[15px] leading-snug font-bold break-words">
                        {displayTitle(item, subjects)}
                      </p>
                    </div>
                    {now && (
                      <div className="space-y-1">
                        <div aria-hidden className="h-1.5 overflow-hidden rounded-pill bg-revio-lilac">
                          <div
                            className="h-full rounded-pill bg-revio-social-text"
                            style={{ width: `${now.percent}%` }}
                          />
                        </div>
                        <p className="text-xs text-revio-text-readable">
                          {place ? `${place} · ` : ""}fin dans {formatDuration(now.minutesLeft)}
                        </p>
                      </div>
                    )}
                    <p
                      className={cn(
                        "flex flex-wrap items-center gap-x-2 gap-y-1 text-xs",
                        !now && subTextClass(item.kind),
                      )}
                    >
                      <span>{KIND_LABELS[item.kind]}</span>
                      {!now && place && <span>· {place}</span>}
                      {item.recurring && (
                        <span className="inline-flex items-center gap-1">
                          <Repeat className="size-3" aria-hidden /> répété
                        </span>
                      )}
                      {conflicts.has(item.key) && (
                        <span className="inline-flex items-center gap-1 font-bold">
                          <TriangleAlert className="size-3" aria-hidden /> chevauche un autre créneau
                        </span>
                      )}
                      {item.planStatus && (
                        <Badge variant="secondary" className="text-secondary-foreground">
                          {PLAN_STATUS_LABELS[item.planStatus]}
                        </Badge>
                      )}
                      {item.source === "exam" && <span>· modifiable depuis l&apos;Accueil</span>}
                    </p>
                    {item.planReason && (
                      <details className="text-xs">
                        <summary className="min-h-6 cursor-pointer">Pourquoi cette séance ?</summary>
                        <p className="mt-1">{item.planReason}</p>
                      </details>
                    )}
                    {checkable && (
                      <button
                        type="button"
                        aria-pressed={checked}
                        aria-label={`${checked ? "Validé" : "Valider"} : ${item.title}`}
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const res = await setEventCheck({
                              eventId: item.id,
                              date: item.date,
                              checked: !checked,
                            });
                            setMessage(res.ok ? null : res.error.message);
                          })
                        }
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60",
                          checked
                            ? "bg-revio-lime text-revio-midnight"
                            : "border-2 border-dashed border-primary bg-card text-foreground",
                        )}
                      >
                        <Check className="size-4" strokeWidth={3} aria-hidden />
                        {checked ? "Validé" : "Valider"}
                      </button>
                    )}
                    {event && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {item.planStatus === "recommended" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="min-h-11 shadow-none"
                            disabled={pending}
                            aria-label={`Accepter ${item.title}`}
                            onClick={() => changeStatus(event.id, "accepted")}
                          >
                            Accepter
                          </Button>
                        )}
                        {item.planStatus === "accepted" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="min-h-11 shadow-none"
                            disabled={pending}
                            aria-label={`Verrouiller ${item.title}`}
                            onClick={() => changeStatus(event.id, "locked")}
                          >
                            Verrouiller
                          </Button>
                        )}
                        {item.planStatus === "locked" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="min-h-11 shadow-none"
                            disabled={pending}
                            aria-label={`Déverrouiller ${item.title}`}
                            onClick={() => changeStatus(event.id, "accepted")}
                          >
                            Déverrouiller
                          </Button>
                        )}
                        <Button
                          size="icon-lg"
                          variant="secondary"
                          className="shadow-none"
                          aria-label={`Modifier ${item.title}`}
                          onClick={() => setEditing(item.key)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="icon-lg"
                          variant="secondary"
                          className="shadow-none"
                          aria-label={`Supprimer ${item.title}`}
                          disabled={pending}
                          onClick={() => {
                            if (
                              event.recurrence !== "none" &&
                              !window.confirm("Supprimer tout l'événement répété (toutes les occurrences) ?")
                            )
                              return;
                            start(async () => {
                              const res = await deleteEvent(event.id);
                              setMessage(res.ok ? null : res.error.message);
                            });
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
                {lunch?.afterKey === item.key && (
                  <div className="grid grid-cols-[38px_30px_minmax(0,1fr)] items-center gap-x-2">
                    <span />
                    <span />
                    <p className="flex items-center gap-2 text-xs text-revio-text-secondary">
                      <span
                        aria-hidden
                        className="h-0 flex-1 border-t-2 border-dotted border-revio-lilac-line"
                      />
                      Pause déjeuner · {formatDuration(lunch.minutes)}
                      <span
                        aria-hidden
                        className="h-0 flex-1 border-t-2 border-dotted border-revio-lilac-line"
                      />
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </section>
  );
}
