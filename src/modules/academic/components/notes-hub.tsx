import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { NotesOverview } from "../server/overview";
import { HashDetails } from "./hash-details";
import { TargetForm } from "./target-form";
import { formatAverage1 } from "../domain/format";

const LINE =
  "flex min-h-14 items-center gap-3 px-4 py-2 outline-none focus-visible:ring-4 focus-visible:ring-ring/50";

/**
 * « Mes notes », the tools under « Et si j'avais… » (passe de finition, D-133): the exams and the goal, as two lines of
 * one card. The goal line opens the form in place, also from the banner link (`#target`).
 */
export function NotesHub({ data }: { data: NotesOverview }) {
  const { dashboard, snapshot } = data;
  const next = dashboard.upcomingExams[0];
  const examHint = next
    ? next.inDays === 0
      ? "Aujourd'hui"
      : next.inDays === 1
        ? "Demain"
        : `Dans ${next.inDays} jours`
    : "Aucun pour l'instant";
  const target = snapshot.targetAverage;
  return (
    <div className="divide-y divide-revio-lilac-line overflow-hidden rounded-3xl border-[1.5px] border-revio-lilac-line bg-card">
      <ul aria-label="Mes notes">
        <li>
          <Link href="/notes/examens" className={LINE}>
            <span aria-hidden className="text-xl">
              📅
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block font-heading text-[15px] font-bold">Examens à venir</strong>
              <span className="block text-sm text-revio-text-readable">{examHint}</span>
            </span>
            <ChevronRight aria-hidden className="size-5 text-revio-text-readable" />
          </Link>
        </li>
      </ul>
      <HashDetails className="group">
        <summary className={`${LINE} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
          <span aria-hidden className="text-xl">
            🎯
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block font-heading text-[15px] font-bold">Mon objectif de moyenne</strong>
            <span className="block text-sm text-revio-text-readable">
              {target === null ? "Pas encore choisi" : formatAverage1(target)}
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className="size-5 text-revio-text-readable transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <div className="px-4 pb-4">
          <TargetForm target={target} />
        </div>
      </HashDetails>
    </div>
  );
}
