"use client";

import { useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Target } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tileHue } from "../domain/subject-look";
import { formatAverage1 } from "../domain/format";
import { MENTIONS } from "../domain/overview";
import type { Proposals, ReachProposal, WhatIfProposal } from "../domain/proposals";
import type { ScenarioInput } from "../schemas";

const mentionOf = (average: number | null) =>
  average === null ? "" : ([...MENTIONS].reverse().find((m) => average >= m.min)?.label ?? "");

const g = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");

function ReachCard({ p }: { p: ReachProposal }) {
  const r = p.result;
  return (
    <li className="relative flex flex-col gap-2 overflow-hidden rounded-[26px] bg-[linear-gradient(160deg,#7b2ff7,#5b1bc4_55%,#332a8f)] p-4 text-left text-white shadow-[0_18px_36px_-22px_rgb(51_42_143/0.9)] transition-transform hover:-translate-y-1 motion-reduce:transition-none">
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-8 size-28 rounded-full bg-revio-lime/15"
      />
      <span className="relative inline-flex items-center gap-1.5 text-xs font-semibold text-[#e6e0ff]">
        <Target className="size-3.5" aria-hidden /> Pour atteindre {g(p.target)}
        {p.scope === "overall" ? " de moyenne générale" : ` en ${p.subjectName}`}
      </span>
      <strong className="font-heading text-base leading-tight font-bold">{p.subjectName}</strong>
      {r.status === "reachable" ? (
        <>
          <span className="font-heading text-[36px] leading-none font-black text-revio-lime tabular-nums">
            {g(r.requiredValue)}
            <span className="text-base font-bold text-white"> /20</span>
          </span>
          <span className="text-xs text-[#e6e0ff]">à obtenir au prochain contrôle (coefficient 1)</span>
          <Link
            href={`/notes/simulateur?matiere=${p.subjectId}&note=${r.requiredValue}`}
            className="mt-auto inline-flex min-h-11 items-center gap-1 self-start rounded-full bg-revio-lime px-4 font-heading text-sm font-bold text-revio-midnight transition-transform outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none"
          >
            Essayer dans le simulateur <ArrowRight className="size-4" aria-hidden />
          </Link>
        </>
      ) : r.status === "guaranteed" ? (
        <span className="text-sm">Objectif déjà garanti, même avec 0 au prochain contrôle.</span>
      ) : r.status === "impossible" ? (
        <span className="text-sm">
          Une seule note ne suffit pas : même 20/20 donnerait {formatAverage1(r.best)}. Il faudra plusieurs
          évaluations.
        </span>
      ) : (
        <span className="text-sm">
          Cette matière n&apos;a pas d&apos;effet sur la moyenne (coefficient nul).
        </span>
      )}
    </li>
  );
}

function WhatIfCard({
  p,
  index,
  today,
  onSave,
}: {
  p: WhatIfProposal;
  index: number;
  today: number | null;
  onSave: (input: ScenarioInput) => Promise<ActionResult<{ id: string }>>;
}) {
  const [pending, start] = useTransition();
  const mention = mentionOf(p.overallAfter);
  const diff = p.overallAfter !== null && today !== null ? p.overallAfter - today : null;
  return (
    <li
      className="flex flex-col gap-2 rounded-[26px] p-4 text-left shadow-sm transition-transform hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none"
      style={{ background: tileHue(index + 1).bg, color: tileHue(index + 1).fg }}
    >
      <span className="text-xs font-semibold">
        <span aria-hidden>✨ </span>Si tu as {g(p.value)}/20 en {p.subjectName}
      </span>
      <span className="font-heading text-[34px] leading-none font-black tabular-nums">
        {p.overallAfter === null ? "—" : formatAverage1(p.overallAfter)}
      </span>
      <span className="text-xs font-semibold">de moyenne générale</span>
      <span className="text-xs font-medium">
        {diff === null
          ? ""
          : `${diff >= 0.05 ? "+" : diff <= -0.05 ? "−" : ""}${formatAverage1(Math.abs(diff))} par rapport à aujourd'hui`}
        {mention ? ` · ${mention}` : ""}
      </span>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        aria-label="Enregistrer comme scénario"
        className="mt-auto min-h-11 self-start rounded-full border-0 bg-white font-heading font-bold text-revio-midnight transition-transform hover:scale-105 hover:bg-white active:scale-95 motion-reduce:transition-none"
        onClick={() =>
          start(async () => {
            const res = await onSave({
              name: `${p.subjectName} : ${g(p.value)}/20`.slice(0, 60),
              hypotheses: [{ subjectId: p.subjectId, value: p.value, maxValue: 20, coefficient: 1 }],
            });
            if (res.ok) toast.success("Scénario enregistré.");
            else toast.error(res.error.message);
          })
        }
      >
        Enregistrer
      </Button>
    </li>
  );
}

/**
 * The proposals, shown straight away as cards: the grade to get to reach a goal, and what a few grades would give.
 * Everything is computed from the person's grades and goals (the simulator's rules); nothing is a forecast.
 */
export function ProposalCards({
  proposals,
  today,
  onSave,
}: {
  proposals: Proposals;
  today: number | null;
  onSave: (input: ScenarioInput) => Promise<ActionResult<{ id: string }>>;
}) {
  const { reach, whatIf, reachHint } = proposals;
  return (
    <section aria-labelledby="propositions" className="flex flex-col gap-2.5">
      <h3 id="propositions" className="font-heading text-base font-bold">
        <span aria-hidden>💡 </span>Propositions pour toi
      </h3>
      {reach.length === 0 && whatIf.length === 0 ? (
        <p className="rounded-[28px] border-2 border-dashed border-revio-lilac-line p-4 text-sm text-revio-text-readable">
          Ajoute une matière et une note pour voir des propositions.
        </p>
      ) : (
        <>
          <ul
            aria-label="Note à obtenir"
            className={cn("grid gap-3 sm:grid-cols-2", reach.length === 0 && "hidden")}
          >
            {reach.map((p) => (
              <ReachCard key={p.subjectId} p={p} />
            ))}
          </ul>
          {reachHint === "no_goal" && (
            <p className="rounded-2xl bg-brand-soft p-3 text-sm text-revio-text-readable">
              Fixe un objectif de moyenne (dans Mes notes, ou sur une matière) pour voir quelle note viser.
            </p>
          )}
          {reachHint === "all_reached" && (
            <p className="rounded-2xl bg-brand-soft p-3 text-sm text-revio-text-readable">
              Toutes tes matières atteignent leur objectif : bravo.
            </p>
          )}
          {whatIf.length > 0 && (
            <ul aria-label="Et si tu avais…" className="grid gap-3 sm:grid-cols-2">
              {whatIf.map((p, i) => (
                <WhatIfCard key={p.value} p={p} index={i} today={today} onSave={onSave} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
