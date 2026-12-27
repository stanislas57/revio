"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Play } from "lucide-react";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import { SIZE_NAMES } from "@/modules/forest/domain/forest";
import { FIRST_TREE_MINUTES, treeForPlan } from "@/modules/forest/domain/garden";
import { TreeArt } from "@/modules/forest/components/tree-art";
import type { SubjectRef } from "../domain/session-row";
import { startSession } from "../server/actions";
import { SubjectPicker } from "@/modules/academic/components/subject-picker";

/** The preset durations, all shown at once (D-71). An empty value is the free stopwatch. */
const DURATIONS = [
  { value: "25", label: "25 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 h" },
  { value: "90", label: "1 h 30" },
  { value: "", label: "Libre" },
];

function DurationTile({
  d,
  checked,
  onChange,
}: {
  d: { value: string; label: string };
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-[4.5rem] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-white/15 bg-white/10 px-1 text-center font-heading text-sm font-bold text-white has-checked:border-revio-lime has-checked:bg-white/20 has-focus-visible:ring-4 has-focus-visible:ring-white/60">
      <input
        type="radio"
        name="plannedMinutes"
        value={d.value}
        checked={checked}
        onChange={onChange}
        aria-label={d.value ? d.label : "Chrono libre"}
        className="sr-only"
      />
      {/* The tree a completed session grows (D-92): decorative, the sentence under the tiles names it. */}
      <TreeArt size={treeForPlan(d.value ? Number(d.value) : null) ?? "sprout"} className="h-7 w-auto" />
      <span aria-hidden>{d.label}</span>
    </label>
  );
}

function harvestSentence(value: string): string {
  const size = treeForPlan(value ? Number(value) : null);
  return size
    ? `À la fin : ${SIZE_NAMES[size].toLowerCase()} dans ta forêt.`
    : `Tu t'arrêtes quand tu veux : pousse dès ${FIRST_TREE_MINUTES} min, l'arbre dépend du temps révisé.`;
}

/**
 * The start of a Focus session, as the « Réviser » card of the phone mockup (D-71, D-92, D-94): on the violet card,
 * the subject in a dropdown (optional, the suggested one preselected), the five durations with the tree each grows,
 * and the lime « Lancer » button. « Options », closed, says how sharing is set, with a link to change it.
 */
export function StartSessionForm({
  defaultShare = true,
  subject = null,
  subjects = [],
  suggestedId = null,
  hueOrder = [],
}: {
  /** Whether the session is shared with friends: the user's setting « Partager mes séances par défaut ». */
  defaultShare?: boolean;
  /** The subject chosen before arriving here (a link from the home or from Notes). */
  subject?: SubjectRef | null;
  /** The person's subjects, to pick one (optional, D-92). */
  subjects?: readonly SubjectRef[];
  /** The subject Revio suggests: the one furthest below its goal (Revio convention). */
  suggestedId?: string | null;
  /** The ids in the order of « Mes matières »: each subject keeps the colour of its tile (D-103). */
  hueOrder?: readonly string[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [planned, setPlanned] = useState("45");
  const [subjectId, setSubjectId] = useState<string>(subject?.id ?? suggestedId ?? "");
  const chosen = subjects.find((s) => s.id === subjectId) ?? (subject?.id === subjectId ? subject : null);
  const choices = subject && !subjects.some((s) => s.id === subject.id) ? [subject, ...subjects] : subjects;
  const duration = DURATIONS.find((d) => d.value === planned);
  const label = planned ? `Lancer ${duration?.label}` : "Lancer le chrono libre";
  const tree = treeForPlan(planned ? Number(planned) : null);

  return (
    <section
      id="nouvelle-seance"
      aria-labelledby="start-title"
      className="relative scroll-mt-20 overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#7b2ff7_0%,#5b1bc4_45%,#332a8f_100%)] p-5 text-white shadow-[0_20px_40px_-20px_rgba(51,42,143,0.8)] sm:p-6"
    >
      <span aria-hidden className="absolute -top-16 -right-12 size-48 rounded-full bg-revio-lime/15" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#e6e0ff]">Réviser</p>
          <h2 id="start-title" className="font-heading text-2xl leading-tight font-black tracking-[-0.02em]">
            Prêt à faire pousser un arbre&nbsp;?
          </h2>
        </div>
        <TreeArt size={tree ?? "sprout"} className="h-16 w-auto shrink-0 drop-shadow-lg" />
      </div>

      <form
        className="relative mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await startSession({
              mode: planned ? "countdown" : "free",
              plannedMinutes: planned ? Number(planned) : undefined,
              visibility: defaultShare ? "friends" : "private",
              subjectId: chosen?.id,
            });
            setError(res.ok ? null : res.error.message);
            // The server action does not revalidate the page: show the running session.
            if (res.ok) router.refresh();
          });
        }}
      >
        {choices.length > 0 && (
          // In the colours of the card (D-96): translucent, white text, the chosen subject in a lime badge.
          <div className="space-y-2.5 rounded-3xl bg-white/12 p-3.5 ring-1 ring-white/25">
            <div className="flex items-center justify-between gap-2 px-1">
              <label htmlFor="start-subject" className="font-heading text-sm font-bold">
                Quelle matière ?
              </label>
              <span
                aria-hidden
                className="inline-flex items-center gap-1 rounded-full bg-revio-lime px-2.5 py-0.5 text-xs font-black text-revio-midnight"
              >
                {chosen ? `${subjectEmoji(chosen.name)} ${chosen.name}` : "🌱 Libre"}
              </span>
            </div>
            {/* A list that grows with the subjects: the coloured subject dropdown (D-94, D-103). */}
            <SubjectPicker
              tone="violet"
              id="start-subject"
              value={subjectId}
              onValueChange={setSubjectId}
              none={{ label: "Sans matière", hint: "Compte quand même pour ta forêt" }}
              subjects={choices.map((s) => ({
                id: s.id,
                name: s.name,
                hue: hueOrder.includes(s.id) ? hueOrder.indexOf(s.id) : undefined,
                hint: s.id === suggestedId ? "Suggérée : la plus loin de ton objectif" : undefined,
              }))}
            />
            <p className="px-1 text-sm text-[#e6e0ff]" aria-live="polite">
              {chosen ? (
                <>
                  Séance pour <strong className="font-heading text-white">{chosen.name}</strong>
                  {chosen.id === suggestedId && " : la plus loin de ton objectif (convention Revio)."}
                </>
              ) : (
                "Séance sans matière : elle compte quand même pour ta forêt."
              )}
            </p>
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-[#e6e0ff]">Combien de temps ?</legend>
          <div className="grid grid-cols-5 gap-2">
            {DURATIONS.map((d) => (
              <DurationTile
                key={d.value || "free"}
                d={d}
                checked={planned === d.value}
                onChange={() => setPlanned(d.value)}
              />
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-revio-lime px-6 font-heading text-lg font-black text-revio-midnight shadow-[0_0_0_6px_rgba(198,244,50,0.18)] transition-transform outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60 motion-safe:active:scale-[0.98]"
        >
          <Play aria-hidden className="size-5" />
          {pending ? "Démarrage…" : label}
        </button>
        <p className="text-center text-sm text-[#e6e0ff]" aria-live="polite">
          {harvestSentence(planned)}
        </p>
        <p className="text-xs text-[#e6e0ff]">
          Si tu arrêtes une séance prévue avant la fin, seul l&apos;arbre en cours meurt : ta forêt reste.
          Convention Revio.
        </p>

        <details className="group rounded-3xl border border-white/20 bg-white/10">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 font-heading text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-white/60">
            Options
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-4 border-t border-white/20 p-4 text-sm">
            <p className="text-xs">
              Partage avec tes amis : {defaultShare ? "activé" : "désactivé"} dans{" "}
              <Link href="/profil#reglages" className="font-semibold underline underline-offset-4">
                tes réglages
              </Link>
              .
            </p>
          </div>
        </details>
      </form>
    </section>
  );
}
