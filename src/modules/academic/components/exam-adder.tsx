"use client";

import { useState, useTransition } from "react";
import { CalendarPlus } from "lucide-react";
import { blobRadius, cardRadius, chipRadius } from "@/components/revio/organic-radius";
import { celebrate } from "@/components/revio/confetti";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { cn } from "@/lib/utils";
import { TimeSlider } from "@/modules/agenda/components/event-pickers";
import { asTime, hourLabel, type TimeRange } from "@/modules/agenda/domain/event-picker";
import {
  calendarWeeks,
  EXAM_KINDS,
  examTitle,
  inDaysLabel,
  quickDates,
  type ExamKind,
} from "../domain/exam-picker";
import type { Subject } from "../domain/types";
import { addExam } from "../server/actions";
import { FormMessage } from "./fields";

const longDay = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const monthName = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" });
/** Where the sliders start when hours are added: a morning test. */
const EXAM_RANGE: TimeRange = { start: 8 * 60, end: 10 * 60 };

const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const dayName = (iso: string) => longDay.format(new Date(`${iso}T00:00:00Z`));

/** The tint of the n-th subject pill: lilac, blush, outlined. */
const PILL = ["bg-revio-lilac", "bg-revio-blush", "border-[1.5px] border-revio-lilac-line bg-card"] as const;

/**
 * « Ajouter un examen » without typing (D-51): pills for the kind (DS, Contrôle, Oral…), pills for the subject (or none),
 * and a small calendar where a day is picked, with ready-made days above it. A live card shows what will be saved. The
 * same `addExam` action as before saves it, so validation and owner-only rules are the server's. Native radio inputs:
 * arrows, Space and screen readers work as for any radio group, and every target is at least 44 px.
 */
export function ExamAdder({
  subjects,
  today,
  onDone,
}: {
  subjects: Subject[];
  today: string;
  onDone: () => void;
}) {
  const [kind, setKind] = useState<ExamKind | null>(null);
  const [subjectId, setSubjectId] = useState<string>("");
  const [day, setDay] = useState<string | null>(null);
  const [weeks, setWeeks] = useState(5);
  const [noHours, setNoHours] = useState(true);
  const [range, setRange] = useState<TimeRange>(EXAM_RANGE);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const subject = subjects.find((s) => s.id === subjectId) ?? null;
  const title = kind ? examTitle(kind, subject?.name ?? null) : null;
  const rows = calendarWeeks(today, weeks);
  const inDays = day ? Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000) : null;
  const ready = kind !== null && day !== null;

  function save() {
    if (!title || !day) return;
    setMessage(null);
    start(async () => {
      const res = await addExam({
        title,
        examOn: day,
        subjectId: subjectId === "" ? null : subjectId,
        startTime: noHours ? "" : asTime(range.start),
        endTime: noHours ? "" : asTime(range.end),
      });
      if (res.ok) {
        void celebrate({ particleCount: 30 });
        onDone();
      } else setMessage(res.error.message);
    });
  }

  return (
    <div
      id="exam-form"
      className="space-y-6 [border-radius:34px_28px_38px_30px/30px_36px_28px_34px] bg-brand-soft p-5 sm:p-6"
    >
      <fieldset className="space-y-3">
        <legend className="font-heading text-lg font-bold">1. Quel examen ?</legend>
        <div className="flex flex-wrap gap-2.5">
          {EXAM_KINDS.map((k, i) => (
            <label key={k} className="relative">
              <input
                type="radio"
                name="exam-kind"
                className="peer sr-only"
                checked={kind === k}
                onChange={() => setKind(k)}
              />
              <span
                style={chipRadius(i)}
                className="flex min-h-11 cursor-pointer items-center bg-background px-5 font-heading font-bold peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50"
              >
                {k}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-heading text-lg font-bold">
          2. Quelle matière ?{" "}
          <span className="text-sm font-normal text-revio-text-readable">(facultatif)</span>
        </legend>
        <div className="flex flex-wrap gap-2.5">
          {[{ id: "", name: "Aucune" }, ...subjects].map((s, i) => (
            <label key={s.id || "none"} className="relative">
              <input
                type="radio"
                name="exam-subject"
                className="peer sr-only"
                checked={subjectId === s.id}
                onChange={() => setSubjectId(s.id)}
              />
              <span
                style={chipRadius(i + 2)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2 px-5 font-heading font-bold text-foreground peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
                  s.id === ""
                    ? "border-[1.5px] border-dashed border-primary bg-background"
                    : PILL[i % PILL.length],
                )}
              >
                {s.id !== "" && "color" in s && s.color && (
                  <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                )}
                {s.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-heading text-lg font-bold">3. Quel jour ?</legend>
        <div className="flex flex-wrap gap-2.5">
          {quickDates(today).map((q, i) => (
            <label key={q.iso} className="relative">
              <input
                type="radio"
                name="exam-day-quick"
                className="peer sr-only"
                checked={day === q.iso}
                onChange={() => setDay(q.iso)}
              />
              <span
                style={chipRadius(i + 1)}
                className="flex min-h-11 cursor-pointer items-center border-2 border-dashed border-primary bg-background px-4 text-sm font-semibold text-brand-text peer-checked:border-solid peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50"
              >
                {q.label}
              </span>
            </label>
          ))}
        </div>
        <div className="space-y-1.5 rounded-[26px] bg-background p-3 sm:p-4">
          <div
            aria-hidden
            className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-revio-text-secondary"
          >
            {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          {rows.map((week, w) => {
            // The month of a week is the one of its Thursday; its name is written when it changes.
            const month = cap(monthName.format(new Date(`${week[3]!.iso}T00:00:00Z`)));
            const prev = rows[w - 1];
            const showMonth = !prev || prev[3]!.iso.slice(5, 7) !== week[3]!.iso.slice(5, 7);
            return (
              <div key={week[0]!.iso} className="space-y-1">
                {showMonth && <p className="pt-1 text-xs font-bold text-revio-text-readable">{month}</p>}
                <div className="grid grid-cols-7 gap-1.5">
                  {week.map((d, k) => (
                    <label key={d.iso} className="relative">
                      <input
                        type="radio"
                        name="exam-day"
                        className="peer sr-only"
                        aria-label={`${dayName(d.iso)}, ${inDaysLabel(d.inDays)}`}
                        disabled={d.past}
                        checked={day === d.iso}
                        onChange={() => setDay(d.iso)}
                      />
                      <span
                        aria-hidden
                        style={blobRadius(w * 7 + k)}
                        className={cn(
                          "grid min-h-11 w-full cursor-pointer place-items-center font-heading text-base font-bold tabular-nums peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-disabled:cursor-not-allowed peer-disabled:opacity-35",
                          d.weekend ? "bg-revio-blush" : "bg-brand-soft",
                          d.inDays === 0 && "shadow-[0_0_0_2px_var(--revio-social)]",
                        )}
                      >
                        {d.day}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setWeeks((n) => Math.min(n + 4, 52))}
            disabled={weeks >= 52}
            className="mt-1 min-h-11 w-full rounded-full border-2 border-dashed border-primary px-4 text-sm font-semibold text-brand-text outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-40"
          >
            Voir plus tard
          </button>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-heading text-lg font-bold">
          4. À quelle heure ?{" "}
          <span className="text-sm font-normal text-revio-text-readable">(facultatif)</span>
        </legend>
        <TimeSlider
          idp="exam-"
          range={range}
          onChange={setRange}
          allDay={noHours}
          onAllDay={setNoHours}
          allDayLabel="Heure pas encore connue"
        />
      </fieldset>

      <div
        style={cardRadius(0)}
        className="flex flex-wrap items-center justify-between gap-4 bg-[image:var(--revio-exam-gradient)] p-5 text-white"
        role="status"
        aria-live="polite"
      >
        <span className="min-w-0">
          <strong className="block font-heading text-xl font-extrabold break-words">
            {title ?? "Choisis le type d'examen"}
          </strong>
          <span className="text-sm text-white/90">
            {day && inDays !== null
              ? `${cap(dayName(day))} · ${inDaysLabel(inDays)}${
                  noHours ? "" : ` · ${hourLabel(range.start)} → ${hourLabel(range.end)}`
                }`
              : "Et un jour dans le calendrier"}
          </span>
        </span>
        <ChunkyButton
          type="button"
          size="lg"
          disabled={!ready || pending}
          onClick={save}
          className="min-h-12 bg-white text-revio-deep hover:bg-white/90 disabled:bg-white/60"
        >
          <CalendarPlus aria-hidden /> Ajouter l&apos;examen
        </ChunkyButton>
      </div>
      <FormMessage text={message} />
    </div>
  );
}
