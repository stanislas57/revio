"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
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
import { tileHue } from "../domain/subject-look";
import { scenarioTint } from "./tints";

const MIN = 10;
const MAX = 18;
const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - MIN) / (MAX - MIN)) * 100))}%`;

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
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(150deg,#c2187a,#7b2ff7_52%,#2f5bd8)] text-2xl shadow-[0_10px_20px_-10px_rgb(123_47_247/0.9)]"
          >
            🔮
          </span>
          <div>
            <h2 id="sc-titre" className="font-heading text-[24px] font-black">
              Scénarios
            </h2>
            <p className="text-[13px] text-revio-text-readable">
              Des propositions calculées avec tes notes, et tes scénarios enregistrés
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          aria-expanded={open}
          aria-controls="nouveau-scenario"
          onClick={() => setOpen((v) => !v)}
          className="min-h-11 rounded-full border-0 bg-[linear-gradient(135deg,#7b2ff7,#a322d0_55%,#c0157a)] px-4 font-heading text-[13px] font-bold text-white shadow-[0_10px_22px_-12px_rgb(123_47_247/0.9)] transition-transform hover:-translate-y-0.5 hover:text-white active:scale-95 motion-reduce:transition-none"
        >
          <Plus aria-hidden /> Nouveau scénario
        </Button>
      </div>

      <div
        role="img"
        aria-label={`Moyenne générale aujourd'hui : ${today === null ? "inconnue" : formatAverage1(today)}. ${projected.length} scénario${projected.length > 1 ? "s" : ""} enregistré${projected.length > 1 ? "s" : ""}.`}
        className="relative h-[130px] overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#ede4ff,#ffe3f2_50%,#e3eeff)] px-5 dark:bg-[linear-gradient(120deg,#2a1f55,#3d1630_50%,#16264d)]"
      >
        <svg
          aria-hidden
          viewBox="0 0 400 20"
          preserveAspectRatio="none"
          className="absolute inset-x-5 top-[64px] h-5 w-[calc(100%-40px)]"
        >
          <defs>
            <linearGradient id="sc-track" x1="0" x2="1">
              <stop offset="0" stopColor="#7b2ff7" />
              <stop offset="0.5" stopColor="#c0157a" />
              <stop offset="1" stopColor="#c6f432" />
            </linearGradient>
          </defs>
          <path
            d="M0 10 C 60 0, 100 20, 160 10 S 260 0, 320 10 S 380 18, 400 8"
            fill="none"
            stroke="url(#sc-track)"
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
                className="absolute top-[62px] size-[22px] -translate-x-1/2 animate-in rounded-full border-[3px] border-card duration-500 zoom-in-50 fade-in motion-reduce:animate-none motion-reduce:transition-none"
                style={{ left: pos(after), backgroundColor: scenarioTint(i) }}
              />
            ),
          )}
          {today !== null && (
            <>
              <span
                className="absolute top-[22px] -translate-x-1/2 rounded-full bg-revio-deep px-2.5 py-0.5 font-heading text-[12px] font-bold text-white tabular-nums shadow-md"
                style={{ left: pos(today) }}
              >
                {formatAverage1(today)}
              </span>
              <span
                className="absolute top-[58px] size-[30px] -translate-x-1/2 rounded-full border-[3px] border-white bg-revio-deep shadow-md"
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
          <p className="rounded-[28px] border-2 border-dashed border-revio-lilac-line bg-card/70 p-4 text-sm text-revio-text-readable">
            <span aria-hidden className="mr-1">
              🌱
            </span>
            Aucun scénario enregistré. Essaie une proposition ci-dessus, ou le simulateur, puis « Enregistrer
            comme scénario ».
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {projected.map(({ s, after }, i) => {
              const tint = scenarioTint(i);
              const hue = tileHue(i);
              const mention = mentionOf(after);
              return (
                <li
                  key={s.id}
                  className="flex animate-in flex-col gap-3 rounded-[26px] p-4 text-left shadow-sm transition-transform duration-300 fade-in slide-in-from-bottom-2 hover:-translate-y-1 hover:shadow-md motion-reduce:animate-none motion-reduce:transition-none"
                  style={{ background: hue.bg, color: hue.fg }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="block font-heading text-base leading-tight font-bold break-words">
                        <span
                          aria-hidden
                          className="mr-2 inline-block size-3 rounded-full"
                          style={{ backgroundColor: tint }}
                        />
                        {s.name}
                      </strong>
                      <span className="mt-1 block text-xs font-medium">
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
                      <strong className="block rounded-2xl bg-white/80 px-2.5 py-1 font-heading text-[26px] leading-none font-black tabular-nums">
                        {after === null ? "—" : formatAverage1(after)}
                      </strong>
                      <span className="text-xs font-semibold">{mention}</span>
                    </div>
                  </div>
                  <div className="mt-auto flex gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      className="min-h-11 grow rounded-full bg-white font-heading font-bold text-revio-midnight shadow-none hover:bg-white/80"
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
                      className="rounded-full bg-white/70 text-revio-midnight shadow-none hover:bg-white"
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
