"use client";

import { useState, useTransition } from "react";
import { BookOpen, CalendarPlus, GraduationCap, Ban, Sparkles, Save } from "lucide-react";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { cardRadius } from "@/components/revio/organic-radius";
import { celebrate } from "@/components/revio/confetti";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/modules/academic/components/fields";
import { cn } from "@/lib/utils";
import { addDays, formatLongDate } from "../domain/dates";
import {
  asTime,
  hourLabel,
  inDaysLabel,
  quickDays,
  rangeOf,
  repeatChoices,
  suggestTitle,
  type TimeRange,
} from "../domain/event-picker";
import {
  EVENT_KINDS,
  KIND_LABELS,
  RECURRENCES,
  RECURRENCE_LABELS,
  type CalendarEvent,
  type EventKind,
  type Recurrence,
} from "../domain/types";
import { addEvent, updateEvent } from "../server/actions";
import { DayPicker, PillRadios, TimeSlider } from "./event-pickers";

type Props = {
  subjects: { id: string; name: string; color?: string | null }[];
  /** Existing event to edit; omit to create. */
  event?: CalendarEvent;
  defaultDate: string;
  /** Today (ISO) in the person's time zone. */
  today: string;
  onDone?: () => void;
};

/** The look of each kind of event, as on the timetable: Deep Violet revision, lilac class, dashed unavailable, outlined other. */
const KIND_LOOK: Record<EventKind, { icon: typeof BookOpen; card: string }> = {
  study: { icon: BookOpen, card: "bg-revio-deep text-white" },
  class: { icon: GraduationCap, card: "bg-revio-lilac text-foreground" },
  unavailable: { icon: Ban, card: "border-2 border-dashed border-revio-lilac-line bg-muted text-foreground" },
  other: { icon: Sparkles, card: "border-[1.5px] border-revio-lilac-line bg-card text-foreground" },
};

function Section({
  title,
  hint,
  children,
  n,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  n: number;
}) {
  return (
    <section style={cardRadius(n)} className="space-y-3 bg-brand-soft p-4 sm:p-5" aria-label={title}>
      <h3 className="font-heading text-lg font-bold">
        {title} {hint && <span className="text-sm font-normal text-revio-text-readable">{hint}</span>}
      </h3>
      {children}
    </section>
  );
}

/**
 * « Saisie détaillée » and « Modifier » of the agenda, playful (D-53): big cards for the kind, pills for the subject, a little
 * calendar for the day, sliders for the hours, pills for the repetition. Nothing to type but an optional name (Revio proposes
 * one) and an optional place. The same `addEvent` / `updateEvent` actions as before save it, so every rule is the server's.
 * Editing an event changes its whole series.
 */
export function EventForm({ subjects, event, defaultDate, today, onDone }: Props) {
  const [kind, setKind] = useState<EventKind>(event?.kind ?? "study");
  const [subjectId, setSubjectId] = useState<string>(event?.subjectId ?? "");
  const [named, setNamed] = useState<string | null>(event ? event.title : null);
  const [startsOn, setStartsOn] = useState(event?.startsOn ?? defaultDate);
  const [allDay, setAllDay] = useState(event ? event.startTime === null : false);
  const [range, setRange] = useState<TimeRange>(rangeOf(event?.startTime ?? null, event?.endTime ?? null));
  const [location, setLocation] = useState(event?.location ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence>(event?.recurrence ?? "none");
  const [repeatUntil, setRepeatUntil] = useState<string>(
    event && event.recurrence !== "none" ? event.lastOn : addDays(event?.startsOn ?? defaultDate, 91),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const idp = event ? `edit-${event.id}-` : "new-";

  const subject = subjects.find((s) => s.id === subjectId) ?? null;
  const suggested = suggestTitle(kind, subject?.name ?? null);
  const title = named ?? suggested;
  const from = startsOn < today ? startsOn : today;

  function save() {
    const input = {
      title: title.trim() === "" ? suggested : title,
      kind,
      subjectId: subjectId === "" ? null : subjectId,
      startsOn,
      startTime: allDay ? "" : asTime(range.start),
      endTime: allDay ? "" : asTime(range.end),
      recurrence,
      repeatUntil: recurrence === "none" ? "" : repeatUntil,
      location,
    };
    start(async () => {
      const res = event ? await updateEvent(event.id, input) : await addEvent(input);
      if (res.ok) {
        setErrors({});
        setMessage(null);
        if (!event) {
          void celebrate({ particleCount: 25 });
          setNamed(null);
          setLocation("");
        }
        onDone?.();
      } else {
        setErrors(res.error.fields ?? {});
        setMessage(res.error.fields ? null : res.error.message);
      }
    });
  }

  const err = (k: string) =>
    errors[k] ? (
      <p role="alert" className="text-sm font-medium text-destructive">
        {errors[k]}
      </p>
    ) : null;

  return (
    <form
      className="space-y-4 text-left"
      onSubmit={(ev) => {
        ev.preventDefault();
        save();
      }}
    >
      <Section n={0} title="Quoi ?">
        <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {EVENT_KINDS.map((k, i) => {
            const look = KIND_LOOK[k];
            const Icon = look.icon;
            return (
              <label key={k} className="relative">
                <input
                  type="radio"
                  name={`${idp}kind`}
                  className="peer sr-only"
                  checked={kind === k}
                  onChange={() => setKind(k)}
                />
                <span
                  style={cardRadius(i + 1)}
                  className={cn(
                    "flex min-h-[88px] cursor-pointer flex-col items-start justify-between gap-2 p-3 font-heading font-bold opacity-70 ring-offset-2 peer-checked:opacity-100 peer-checked:ring-[3px] peer-checked:ring-primary peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/60",
                    look.card,
                  )}
                >
                  <Icon className="size-6" aria-hidden />
                  {KIND_LABELS[k]}
                </span>
              </label>
            );
          })}
        </div>
        <div className="space-y-2 pt-1">
          <p className="text-sm font-bold">
            Matière <span className="font-normal text-revio-text-readable">(facultatif)</span>
          </p>
          <PillRadios
            name={`${idp}subject`}
            value={subjectId}
            onChange={setSubjectId}
            options={[
              { value: "", label: "Aucune" },
              ...subjects.map((s) => ({ value: s.id, label: s.name, dot: s.color ?? null })),
            ]}
          />
        </div>
        <div className="space-y-1.5 pt-1">
          <label htmlFor={`${idp}title`} className="text-sm font-bold">
            Nom{" "}
            <span className="font-normal text-revio-text-readable">
              (Revio le propose, tu peux le changer)
            </span>
          </label>
          <input
            id={`${idp}title`}
            name="title"
            maxLength={120}
            value={title}
            onChange={(e) => setNamed(e.target.value)}
            aria-invalid={errors.title ? true : undefined}
            className="min-h-11 w-full rounded-2xl border bg-background px-4 text-base"
          />
          {err("title")}
        </div>
      </Section>

      <Section n={1} title="Quel jour ?">
        <PillRadios
          tone="dashed"
          name={`${idp}quick`}
          value={startsOn}
          onChange={(iso) => {
            setStartsOn(iso);
            if (repeatUntil < iso) setRepeatUntil(addDays(iso, 91));
          }}
          options={quickDays(today).map((q) => ({ value: q.iso, label: q.label }))}
        />
        <DayPicker
          name={`${idp}day`}
          value={startsOn}
          today={today}
          from={from}
          onChange={(iso) => {
            setStartsOn(iso);
            if (repeatUntil < iso) setRepeatUntil(addDays(iso, 91));
          }}
        />
        {err("startsOn")}
      </Section>

      <Section n={2} title="À quelle heure ?" hint="(heures de ton fuseau, jamais après minuit)">
        <TimeSlider idp={idp} range={range} onChange={setRange} allDay={allDay} onAllDay={setAllDay} />
        {err("startTime")}
        {err("endTime")}
      </Section>

      <Section n={3} title="Où ?" hint="(facultatif)">
        <input
          id={`${idp}location`}
          name="location"
          aria-label="Lieu (facultatif)"
          placeholder="Salle, lieu…"
          maxLength={60}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="min-h-11 w-full rounded-2xl border bg-background px-4 text-base"
        />
        {err("location")}
      </Section>

      <Section n={4} title="Répéter ?">
        <PillRadios
          name={`${idp}recurrence`}
          value={recurrence}
          onChange={setRecurrence}
          options={RECURRENCES.map((r) => ({ value: r, label: RECURRENCE_LABELS[r] }))}
        />
        {recurrence !== "none" && (
          <div className="space-y-3 pt-1">
            <p className="text-sm font-bold">
              Jusqu&apos;à quand ?{" "}
              <span className="font-normal text-revio-text-readable">(un an au maximum)</span>
            </p>
            <PillRadios
              tone="dashed"
              name={`${idp}until-quick`}
              value={repeatUntil}
              onChange={setRepeatUntil}
              options={repeatChoices(startsOn).map((r) => ({ value: r.iso, label: r.label }))}
            />
            <details className="rounded-2xl">
              <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-brand-text">
                Choisir un autre jour
              </summary>
              <div className="pt-2">
                <DayPicker
                  name={`${idp}until`}
                  value={repeatUntil}
                  today={today}
                  from={startsOn}
                  min={startsOn}
                  onChange={setRepeatUntil}
                />
              </div>
            </details>
            {err("repeatUntil")}
          </div>
        )}
      </Section>

      <div
        style={cardRadius(2)}
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-4 bg-[image:var(--revio-exam-gradient)] p-5 text-white"
      >
        <span className="min-w-0">
          <strong className="block font-heading text-xl font-extrabold break-words">{title}</strong>
          <span className="text-sm text-white/90">
            {formatLongDate(startsOn)} (
            {inDaysLabel(Math.round((Date.parse(startsOn) - Date.parse(today)) / 86_400_000))}) ·{" "}
            {allDay ? "toute la journée" : `${hourLabel(range.start)} → ${hourLabel(range.end)}`}
            {recurrence !== "none" ? ` · ${RECURRENCE_LABELS[recurrence].toLowerCase()}` : ""}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          {event && (
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 text-white hover:bg-white/15 hover:text-white"
              onClick={onDone}
            >
              Annuler
            </Button>
          )}
          <ChunkyButton
            type="submit"
            size="lg"
            disabled={pending}
            className="min-h-12 bg-white text-revio-deep hover:bg-white/90"
          >
            {event ? <Save aria-hidden /> : <CalendarPlus aria-hidden />}
            {event ? "Enregistrer" : "Ajouter à l'agenda"}
          </ChunkyButton>
        </span>
      </div>
      {event && event.recurrence !== "none" && (
        <p className="text-xs text-muted-foreground">Modifie toute la série.</p>
      )}
      <FormMessage text={message} />
    </form>
  );
}
