"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, Info, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import type { AgendaItem } from "@/modules/agenda/domain/types";
import { formatMinutes, parseDecimal } from "../domain/format";
import {
  ALLOCATION_MODES,
  MAX_BUDGET_MINUTES,
  allocateStudyTime,
  type AllocationInput,
  type AllocationMode,
} from "../domain/time-allocation";
import { planWeek } from "../domain/week-plan";
import { placeStudyBlocks } from "../server/plan-actions";
import { Field } from "./fields";

export type SplitSubject = { id: string; name: string; sub: string };

const STEP = 15;
const MAX_SUBJECT = 10 * 60;
/** The design's colours for the subjects, in order: violet, magenta, mid lilac, lilac, pale lilac, blush. */
const PALETTE = [
  { dot: "bg-primary", card: "bg-primary text-primary-foreground", sub: "text-primary-foreground" },
  {
    dot: "bg-revio-social-text",
    card: "bg-revio-social-text text-white dark:text-revio-midnight",
    sub: "text-white dark:text-revio-midnight",
  },
  { dot: "bg-[#a77bfa]", card: "bg-[#a77bfa] text-revio-midnight", sub: "text-revio-midnight" },
  { dot: "bg-[#c9b0f8]", card: "bg-[#c9b0f8] text-revio-midnight", sub: "text-revio-midnight" },
  { dot: "bg-[#e4d4ff]", card: "bg-[#e4d4ff] text-revio-midnight", sub: "text-revio-midnight" },
  { dot: "bg-[#fde4f2]", card: "bg-[#fde4f2] text-revio-midnight", sub: "text-revio-midnight" },
] as const;

const dayHead = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" });
const dayLong = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "UTC" });
const minutesOf = (a: string, b: string) =>
  Number(b.slice(0, 2)) * 60 + Number(b.slice(3)) - (Number(a.slice(0, 2)) * 60 + Number(a.slice(3)));

/**
 * « Répartir mon temps » as in the design: the planned revision of the week (Deep Violet card with its bar and the goal),
 * one row per subject with − and + (15 minutes a press), and the week laid out in the free time of the agenda, with
 * « Placer dans mon emploi du temps ». The starting split follows the priorities and the weekly goal; changing a row
 * re-lays the week. A suggestion under Revio's conventions: it does not forecast what the revision will bring.
 */
export function TimeSplit({
  subjects,
  allocInputs,
  initial,
  goalMinutes,
  week,
}: {
  subjects: SplitSubject[];
  allocInputs: AllocationInput[];
  initial: Record<string, number>;
  goalMinutes: number;
  week: { days: string[]; today: string; nowMinutes: number; byDay: Record<string, AgendaItem[]> };
}) {
  const [minutes, setMinutes] = useState<Record<string, number>>(initial);
  const [hours, setHours] = useState(String(Math.round((goalMinutes / 60) * 100) / 100).replace(".", ","));
  const [mode, setMode] = useState<AllocationMode>("priorities");
  const [placed, setPlaced] = useState(false);
  const [pending, start] = useTransition();

  const rows = useMemo(
    () =>
      [...subjects].sort(
        (a, b) => (initial[b.id] ?? 0) - (initial[a.id] ?? 0) || a.name.localeCompare(b.name, "fr"),
      ),
    [subjects, initial],
  );
  const colour = new Map(rows.map((r, i) => [r.id, PALETTE[Math.min(i, PALETTE.length - 1)]!]));
  const total = Object.values(minutes).reduce((n, m) => n + m, 0);
  const left = goalMinutes - total;

  const plan = useMemo(() => {
    const byDay = new Map(Object.entries(week.byDay));
    return planWeek({
      allocations: rows
        .map((r) => ({ id: r.id, name: r.name, minutes: minutes[r.id] ?? 0 }))
        .filter((a) => a.minutes > 0)
        .sort((a, b) => b.minutes - a.minutes),
      days: week.days,
      byDay,
      today: week.today,
      nowMinutes: week.nowMinutes,
    });
  }, [rows, minutes, week]);

  const change = (id: string, delta: number) => {
    setPlaced(false);
    setMinutes((m) => ({ ...m, [id]: Math.min(MAX_SUBJECT, Math.max(0, (m[id] ?? 0) + delta)) }));
  };
  const unplaced = plan.unplaced.reduce((n, u) => n + u.minutes, 0);
  const top = rows
    .filter((r) => (minutes[r.id] ?? 0) > 0)
    .sort((a, b) => (minutes[b.id] ?? 0) - (minutes[a.id] ?? 0))
    .slice(0, 2);
  const restDay = week.days[week.days.length - 1]!;

  const redistribute = () => {
    const h = parseDecimal(hours);
    if (Number.isNaN(h) || h < 0 || h * 60 > MAX_BUDGET_MINUTES) {
      toast.error("Renseigne un nombre d'heures valide (100 h au maximum).");
      return;
    }
    const result = allocateStudyTime(allocInputs, Math.round(h * 60), mode);
    setPlaced(false);
    setMinutes(
      Object.fromEntries(subjects.map((s) => [s.id, result.find((a) => a.id === s.id)?.minutes ?? 0])),
    );
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <section
          aria-label="Temps de révision prévu"
          className="flex flex-col gap-2.5 [border-radius:40px_30px_36px_44px/34px_42px_30px_38px] bg-revio-deep px-[22px] py-5 text-white"
        >
          <span className="text-[13px] text-revio-deep-text">Temps de révision prévu</span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="font-heading text-[40px] leading-none font-bold tabular-nums">
              {formatMinutes(total)}
            </strong>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold",
                left <= 0 ? "bg-revio-lime text-revio-midnight" : "bg-white/15 text-white",
              )}
            >
              {left <= 0
                ? `Objectif ${formatMinutes(goalMinutes)} atteint`
                : `Objectif ${formatMinutes(goalMinutes)} · encore ${formatMinutes(left)}`}
            </span>
          </div>
          <div aria-hidden className="flex h-4 gap-1">
            {rows
              .filter((r) => (minutes[r.id] ?? 0) > 0)
              .map((r) => (
                <span
                  key={r.id}
                  className={cn("rounded-full", colour.get(r.id)!.dot)}
                  style={{ flexGrow: minutes[r.id], flexBasis: 0 }}
                />
              ))}
          </div>
          <p className="text-[13px] text-revio-deep-text">
            {top.length === 0
              ? "Ajoute du temps à une matière pour voir ta semaine."
              : `Le plus de temps : ${top.map((t) => `${t.name} (${formatMinutes(minutes[t.id] ?? 0)})`).join(" et ")}.`}
          </p>
        </section>

        <ul aria-label="Temps par matière" className="flex flex-col gap-2.5">
          {rows.map((r) => {
            const m = minutes[r.id] ?? 0;
            return (
              <li
                key={r.id}
                className="flex items-center gap-3 [border-radius:26px_20px_24px_22px/22px_26px_20px_24px] border-[1.5px] border-revio-lilac-line bg-card px-3.5 py-2.5"
              >
                <span aria-hidden className={cn("size-3.5 shrink-0 rounded-full", colour.get(r.id)!.dot)} />
                <div className="min-w-0 grow">
                  <strong className="block font-heading text-[15px] font-bold break-words">{r.name}</strong>
                  <span className="block text-xs text-revio-text-readable">{r.sub}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className="rounded-full"
                    aria-label={`Moins de temps pour ${r.name}`}
                    disabled={m <= 0}
                    onClick={() => change(r.id, -STEP)}
                  >
                    <Minus aria-hidden />
                  </Button>
                  <output
                    aria-label={`Temps pour ${r.name}`}
                    className="min-w-[68px] text-center font-heading text-[17px] font-bold tabular-nums"
                  >
                    {m === 0 ? "0" : formatMinutes(m)}
                  </output>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-lg"
                    className="rounded-full shadow-none"
                    aria-label={`Plus de temps pour ${r.name}`}
                    disabled={m >= MAX_SUBJECT}
                    onClick={() => change(r.id, STEP)}
                  >
                    <Plus aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>

        <details className="[border-radius:26px_20px_24px_22px/22px_26px_20px_24px] border bg-card px-4 py-2">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">
            Répartir autrement
          </summary>
          <div className="space-y-3 pb-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                id="tp-hours"
                label="Heures disponibles"
                value={hours}
                inputMode="decimal"
                onChange={(e) => setHours(e.target.value)}
              />
              <div className="space-y-1.5">
                <Label htmlFor="tp-mode">Mode</Label>
                <NativeSelect
                  id="tp-mode"
                  className="w-full"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as AllocationMode)}
                >
                  {ALLOCATION_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>
            <p className="text-xs text-revio-text-readable">
              {ALLOCATION_MODES.find((m) => m.id === mode)?.help}
            </p>
            <Button type="button" variant="outline" className="min-h-11" onClick={redistribute}>
              Répartir
            </Button>
          </div>
        </details>
        <p className="text-xs text-revio-text-readable">
          Revio ne sait pas combien de points une heure de travail te fait gagner : cette répartition indique
          où regarder en premier, selon la convention Revio (priorités, coefficients), ce n&apos;est pas une
          prévision.
        </p>
      </div>

      <section
        aria-labelledby="apercu"
        className="flex min-w-0 flex-col gap-3.5 [border-radius:40px_32px_44px_36px/36px_44px_32px_40px] border bg-card px-5 py-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="apercu" className="font-heading text-[22px] font-bold">
            Aperçu de la semaine
          </h2>
          <span className="text-[13px] text-revio-text-readable">Placé dans tes créneaux libres</span>
        </div>
        <div
          role="region"
          aria-label="Semaine, à faire défiler sur le côté si besoin"
          tabIndex={0}
          className="overflow-x-auto outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <ol className="grid min-w-[560px] grid-cols-7 gap-2">
            {week.days.map((d) => {
              const blocks = plan.blocks.filter((b) => b.date === d);
              const isRest = d === restDay;
              return (
                <li key={d} className="flex min-w-0 flex-col gap-2">
                  <span
                    className={cn(
                      "grid size-11 place-items-center self-center rounded-full border text-center text-[11px] leading-tight",
                      d === week.today ? "border-transparent bg-revio-deep text-white" : "bg-card",
                    )}
                  >
                    <span>
                      <span className="block text-[10px]">{dayHead.format(new Date(`${d}T00:00:00Z`))}</span>
                      <strong className="font-heading text-[15px] font-bold">{Number(d.slice(8))}</strong>
                    </span>
                  </span>
                  <span className="sr-only">{dayLong.format(new Date(`${d}T00:00:00Z`))}</span>
                  {blocks.map((b, i) => {
                    const c = colour.get(b.subjectId)!;
                    return (
                      <div
                        key={`${b.startTime}${b.subjectId}`}
                        className={cn(
                          "flex flex-col gap-0.5 px-2.5 py-2 text-xs",
                          c.card,
                          i % 2
                            ? "[border-radius:16px_20px_18px_22px]"
                            : "[border-radius:20px_16px_22px_18px]",
                        )}
                      >
                        <span className={cn("tabular-nums", c.sub)}>{b.startTime}</span>
                        <strong className="font-heading text-xs leading-tight font-bold [overflow-wrap:anywhere] hyphens-auto">
                          {b.name}
                        </strong>
                        <span className={c.sub}>{formatMinutes(minutesOf(b.startTime, b.endTime))}</span>
                      </div>
                    );
                  })}
                  {blocks.length === 0 && (
                    <span className="grid min-h-12 place-items-center [border-radius:18px_14px_18px_14px] border-2 border-dashed border-revio-lilac-line text-xs text-revio-text-readable">
                      {isRest ? "Repos" : "—"}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex gap-2.5 [border-radius:22px_18px_24px_20px] bg-brand-soft p-3.5 text-[13px] text-revio-text-readable">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p>
            Pas de révision après 21 h, un jour de repos par semaine (
            {dayLong.format(new Date(`${restDay}T00:00:00Z`))}), 3 h par jour au plus, jamais sur un cours ni
            dans le passé : conventions Revio.
            {unplaced > 0 &&
              ` ${formatMinutes(unplaced)} n'ont pas trouvé de place : l'agenda est plein ou le plafond du jour est atteint.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="gradient"
            size="lg"
            className="min-h-12 [border-radius:18px_26px_20px_24px] px-6"
            disabled={pending || plan.blocks.length === 0 || placed}
            onClick={() =>
              start(async () => {
                const res = await placeStudyBlocks(
                  plan.blocks.map((b) => ({
                    subjectId: b.subjectId,
                    date: b.date,
                    startTime: b.startTime,
                    endTime: b.endTime,
                  })),
                );
                if (res.ok) {
                  setPlaced(true);
                  toast.success(
                    res.data.placed === 0
                      ? "Déjà dans ton emploi du temps."
                      : `${res.data.placed} révision${res.data.placed > 1 ? "s" : ""} ajoutée${res.data.placed > 1 ? "s" : ""} à ton emploi du temps.`,
                  );
                } else toast.error(res.error.message);
              })
            }
          >
            <CalendarDays aria-hidden /> Placer dans mon emploi du temps
          </Button>
          {placed && (
            <Link
              href={`/agenda?vue=semaine&date=${week.days[0]}`}
              className="min-h-11 content-center rounded text-sm font-semibold text-brand-text underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Voir ma semaine
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
