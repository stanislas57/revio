"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatAverage1 } from "../domain/format";
import { MENTIONS } from "../domain/overview";
import { projectScenario } from "../domain/scenario";
import type { Subject } from "../domain/types";
import { overallAverage } from "../domain/weighted-average";
import type { ScenarioInput } from "../schemas";
import type { SavedScenario } from "../server/scenarios";
import { buildProposals } from "../domain/proposals";
import { ProposalCards } from "./proposal-cards";
import { ScenarioSimulator } from "./scenario-simulator";
import { RhythmsMock } from "./soon";

const MIN = 10;
const MAX = 18;
const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - MIN) / (MAX - MIN)) * 100))}%`;

/** The look of the n-th saved scenario: lilac, Deep Violet, blush (the design's three). */
const LOOKS = [
  { card: "bg-brand-soft", dot: "bg-revio-lilac", sub: "text-revio-text-readable" },
  { card: "bg-revio-deep text-white", dot: "bg-white", sub: "text-revio-deep-text" },
  { card: "bg-revio-blush", dot: "bg-revio-social-text", sub: "text-revio-text-readable" },
] as const;

function mentionOf(average: number | null): string {
  if (average === null) return "";
  const reached = [...MENTIONS].reverse().find((m) => average >= m.min);
  return reached ? reached.label : "";
}

/**
 * « Scénarios » as in the design, with the person's real saved scenarios: a track from 10 to 18 with today's average
 * and the average each scenario would give, then one card per scenario (what it holds, the average, the mention it
 * reaches). « Nouveau scénario » opens the builder (several hypothetical grades). The design's three « rythmes de
 * révision » are not here: Revio does not know how much revising changes a grade, so it does not forecast one.
 */
export function ScenariosWorkspace({
  subjects,
  saved,
  onSave,
  onDelete,
  overallTarget = null,
}: {
  subjects: Subject[];
  saved: SavedScenario[];
  /** The overall goal (Mes notes): the « reach » proposals aim at it. */
  overallTarget?: number | null;
  onSave: (input: ScenarioInput) => Promise<ActionResult<{ id: string }>>;
  onDelete: (id: string) => Promise<ActionResult<{ id: string }>>;
}) {
  const [open, setOpen] = useState(saved.length === 0);
  const [signal, setSignal] = useState<{ scenario: SavedScenario; n: number } | undefined>();
  const [pending, start] = useTransition();

  const inputs = useMemo(
    () => subjects.map((s) => ({ id: s.id, coefficient: s.coefficient, grades: s.grades })),
    [subjects],
  );
  const today = useMemo(() => overallAverage(inputs), [inputs]);
  const projected = useMemo(
    () => saved.map((s) => ({ s, after: projectScenario(inputs, s.hypotheses).overallAfter })),
    [saved, inputs],
  );
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  const proposals = useMemo(() => buildProposals(subjects, overallTarget), [subjects, overallTarget]);

  return (
    <section aria-labelledby="sc-titre" id="scenarios" className="flex min-w-0 scroll-mt-20 flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="sc-titre" className="font-heading text-[22px] font-bold">
            Scénarios
          </h2>
          <p className="text-[13px] text-revio-text-readable">
            Des propositions calculées avec tes notes, et tes scénarios enregistrés
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          aria-expanded={open}
          aria-controls="nouveau-scenario"
          onClick={() => setOpen((v) => !v)}
          className="min-h-11 [border-radius:22px_16px_20px_18px] border-2 border-dashed border-primary px-4 text-[13px] font-semibold text-brand-text"
        >
          <Plus aria-hidden /> Nouveau scénario
        </Button>
      </div>

      <div
        role="img"
        aria-label={`Moyenne générale aujourd'hui : ${today === null ? "inconnue" : formatAverage1(today)}. ${projected.length} scénario${projected.length > 1 ? "s" : ""} enregistré${projected.length > 1 ? "s" : ""}.`}
        className="relative h-[130px] overflow-hidden [border-radius:30px_26px_32px_28px/26px_32px_26px_30px] border bg-card px-5"
      >
        <svg
          aria-hidden
          viewBox="0 0 400 20"
          preserveAspectRatio="none"
          className="absolute inset-x-5 top-[64px] h-5 w-[calc(100%-40px)]"
        >
          <path
            d="M0 10 C 60 0, 100 20, 160 10 S 260 0, 320 10 S 380 18, 400 8"
            fill="none"
            stroke="var(--revio-lilac)"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
        <div aria-hidden className="absolute inset-x-5 inset-y-0">
          {MENTIONS.map((m) => (
            <span
              key={m.min}
              className="absolute top-12 h-10 w-px bg-revio-lilac-line"
              style={{ left: pos(m.min) }}
            />
          ))}
          {projected.map(({ s, after }, i) =>
            after === null ? null : (
              <span
                key={s.id}
                className={cn(
                  "absolute top-[62px] size-[22px] -translate-x-1/2 rounded-full border-[3px] border-card",
                  LOOKS[i % 3]!.dot,
                  i % 3 === 1 && "bg-revio-deep",
                )}
                style={{ left: pos(after) }}
              />
            ),
          )}
          {today !== null && (
            <>
              <span
                className="absolute top-[26px] -translate-x-1/2 rounded-full bg-revio-deep px-2 py-0.5 text-[11px] font-bold text-white tabular-nums"
                style={{ left: pos(today) }}
              >
                {formatAverage1(today)}
              </span>
              <span
                className="absolute top-[58px] size-[30px] -translate-x-1/2 rounded-full border-[3px] border-card bg-revio-deep shadow-md"
                style={{ left: pos(today) }}
              />
            </>
          )}
          <span className="absolute bottom-3 left-0 text-[11px] text-revio-text-readable tabular-nums">
            {MIN}
          </span>
          {MENTIONS.map((m) => (
            <span
              key={m.label}
              className="absolute bottom-3 -translate-x-1/2 text-[11px] whitespace-nowrap text-revio-text-readable tabular-nums"
              style={{ left: pos(m.min) }}
            >
              {m.label} · {m.min}
            </span>
          ))}
          <span className="absolute right-0 bottom-3 text-[11px] text-revio-text-readable tabular-nums">
            {MAX}
          </span>
        </div>
      </div>

      <ProposalCards proposals={proposals} today={today} onSave={onSave} />

      <section aria-labelledby="mes-scenarios" className="flex flex-col gap-2.5">
        <h3 id="mes-scenarios" className="font-heading text-base font-bold">
          Mes scénarios ({saved.length}/20)
        </h3>
        {projected.length === 0 ? (
          <p className="[border-radius:28px_22px_30px_24px/24px_30px_22px_28px] border border-dashed p-4 text-sm text-revio-text-readable">
            Aucun scénario enregistré. Essaie une proposition ci-dessus, ou le simulateur, puis « Enregistrer
            comme scénario ».
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {projected.map(({ s, after }, i) => {
              const look = LOOKS[i % 3]!;
              const mention = mentionOf(after);
              return (
                <li
                  key={s.id}
                  className={cn(
                    "flex flex-col gap-3 [border-radius:26px_22px_28px_24px/22px_28px_22px_26px] p-4 text-left",
                    look.card,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="block font-heading text-base leading-tight font-bold break-words">
                        <span aria-hidden className={cn("mr-2 inline-block size-3 rounded-full", look.dot)} />
                        {s.name}
                      </strong>
                      <span className={cn("mt-1 block text-xs", look.sub)}>
                        {`${s.hypotheses.length} note${s.hypotheses.length > 1 ? "s" : ""} : ${s.hypotheses
                          .slice(0, 3)
                          .map(
                            (h) =>
                              `${names.get(h.subjectId) ?? "?"} ${String(h.value).replace(".", ",")}/${h.maxValue}`,
                          )
                          .join(", ")}${s.hypotheses.length > 3 ? "…" : ""}`}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <strong className="block font-heading text-[26px] leading-none font-bold tabular-nums">
                        {after === null ? "—" : formatAverage1(after)}
                      </strong>
                      <span className={cn("text-xs", look.sub)}>{mention}</span>
                    </div>
                  </div>
                  <div className="mt-auto flex gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      className="min-h-11 grow shadow-none"
                      onClick={() => {
                        setOpen(true);
                        setSignal((p) => ({ scenario: s, n: (p?.n ?? 0) + 1 }));
                      }}
                    >
                      Charger
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-lg"
                      className="shadow-none"
                      aria-label={`Supprimer le scénario ${s.name}`}
                      disabled={pending}
                      onClick={() =>
                        start(async () => {
                          const res = await onDelete(s.id);
                          if (!res.ok) toast.error(res.error.message);
                        })
                      }
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <RhythmsMock />

      {open && (
        <div id="nouveau-scenario" className="scroll-mt-20">
          <ScenarioSimulator
            subjects={subjects}
            saved={saved}
            onSave={onSave}
            onDelete={onDelete}
            showSaved={false}
            key={signal?.n ?? 0}
            initial={signal?.scenario}
          />
        </div>
      )}
    </section>
  );
}
