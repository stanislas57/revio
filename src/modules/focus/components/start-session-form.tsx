"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, Loader2, Play } from "lucide-react";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import { SIZE_NAMES } from "@/modules/forest/domain/forest";
import { FIRST_TREE_MINUTES, treeForPlan } from "@/modules/forest/domain/garden";
import type { SubjectRef } from "../domain/session-row";
import { startSession } from "../server/actions";

/** The durations of the wheel (D-118). An empty value is the free stopwatch. */
const DURATIONS = [
  { value: "15", label: "15 min", big: "15" },
  { value: "25", label: "25 min", big: "25" },
  { value: "30", label: "30 min", big: "30" },
  { value: "45", label: "45 min", big: "45" },
  { value: "60", label: "1 h", big: "60" },
  { value: "90", label: "1 h 30", big: "90" },
  { value: "", label: "Libre", big: "Libre" },
];
/** Height of a line of the wheel, and width of the subject square, in px. */
const ROW = 80;
const SQUARE = 136;

function harvestSentence(value: string): string {
  const size = treeForPlan(value ? Number(value) : null);
  return size
    ? `À la fin : ${SIZE_NAMES[size].toLowerCase()} dans ta forêt.`
    : `Tu t'arrêtes quand tu veux : pousse dès ${FIRST_TREE_MINUTES} min, l'arbre dépend du temps révisé.`;
}

const reducedMotion = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce");

/**
 * A scroller that snaps on one item: scrolling (finger, wheel, trackpad) picks the item in the middle, and picking an
 * item (click, keyboard) scrolls to it. `axis` is the direction, `size` the size of an item in px.
 *
 * Fluid (D-120): a value picked by scrolling never scrolls the wheel again (no fight with the momentum of the finger),
 * and the pick waits for the end of the scroll (`scrollend` where the browser has it, else 150 ms without movement).
 */
function useSnapPicker(
  ref: RefObject<HTMLDivElement | null>,
  index: number,
  count: number,
  size: number,
  axis: "x" | "y",
  onPick: (i: number) => void,
) {
  const timer = useRef<number | undefined>(undefined);
  const first = useRef(true);
  const fromScroll = useRef(false);
  const latest = useRef({ onPick, index, count, size, axis });
  useLayoutEffect(() => {
    latest.current = { onPick, index, count, size, axis };
  });
  const settle = useRef(() => {
    const el = ref.current;
    if (!el) return;
    const now = latest.current;
    const raw = Math.round((now.axis === "y" ? el.scrollTop : el.scrollLeft) / now.size);
    const i = Math.min(now.count - 1, Math.max(0, raw));
    // Only a real change: the end of a scroll towards the value already chosen changes nothing.
    if (i === now.index) return;
    fromScroll.current = true;
    now.onPick(i);
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || !("onscrollend" in window)) return;
    const onEnd = () => {
      window.clearTimeout(timer.current);
      settle.current();
    };
    el.addEventListener("scrollend", onEnd);
    return () => el.removeEventListener("scrollend", onEnd);
  }, [ref]);
  // Follow a value picked by a tap or the keyboard (first paint: at once; later: smoothly).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const instant = first.current || reducedMotion();
    first.current = false;
    if (fromScroll.current) {
      fromScroll.current = false;
      return;
    }
    window.clearTimeout(timer.current);
    const target = index * size;
    if (Math.abs((axis === "y" ? el.scrollTop : el.scrollLeft) - target) < 2) return;
    el.scrollTo({ [axis === "y" ? "top" : "left"]: target, behavior: instant ? "auto" : "smooth" });
  }, [ref, index, size, axis]);
  return () => {
    window.clearTimeout(timer.current);
    // The fallback for browsers without `scrollend`; with it, `scrollend` usually comes first and clears this.
    timer.current = window.setTimeout(() => settle.current(), 150);
  };
}

/**
 * The look of the wheel follows the finger (D-118, D-120): each number shrinks, fades and tilts away with its
 * distance from the middle, like a drum, computed at each frame of the scroll and written straight on the element
 * (no React render, no CSS transition); the chosen value only changes once the scroll ends.
 */
function paintWheel(el: HTMLDivElement | null) {
  if (!el) return;
  const mid = el.scrollTop + el.clientHeight / 2;
  for (const item of el.querySelectorAll<HTMLElement>("[data-wheel-item]")) {
    const row = item.parentElement;
    if (!row) continue;
    const offset = (row.offsetTop + row.offsetHeight / 2 - mid) / ROW;
    const d = Math.min(1.5, Math.abs(offset));
    // A smooth curve (no corner at the middle): full size there, a third of it one row away.
    const k = 1 - Math.cos((Math.min(d, 1) * Math.PI) / 2);
    item.style.transform = `perspective(420px) rotateX(${(-Math.sign(offset) * Math.min(d, 1.5) * 32).toFixed(2)}deg) scale(${(1 - k * 0.66).toFixed(3)})`;
    item.style.opacity = (1 - Math.min(1, d / 1.4) * 0.8).toFixed(3);
  }
}

/**
 * The start of a session in zen mode (D-118): a big number to choose the time (scroll it up or down, or tap a number),
 * the subject in a small square at the top right (swipe it sideways, or use its arrows), and one round « Lancer »
 * button. Revio puts the suggested subject first. « Options », closed, keeps the sharing state and the stop rule.
 */
export function StartSessionForm({
  defaultShare = true,
  subject = null,
  subjects = [],
  suggestedId = null,
}: {
  /** Whether the session is shared with friends: the user's setting « Partager mes séances par défaut ». */
  defaultShare?: boolean;
  /** The subject chosen before arriving here (a link from the home or from Notes). */
  subject?: SubjectRef | null;
  /** The person's subjects, to pick one (optional, D-92). */
  subjects?: readonly SubjectRef[];
  /** The subject Revio suggests: the one furthest below its goal (Revio convention). */
  suggestedId?: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [planned, setPlanned] = useState("45");

  // The subjects of the square: the one asked or suggested first, then the others, then « Libre » (no subject).
  const all = subject && !subjects.some((s) => s.id === subject.id) ? [subject, ...subjects] : [...subjects];
  const lead = subject?.id ?? suggestedId;
  const ordered = [...all.filter((s) => s.id === lead), ...all.filter((s) => s.id !== lead)];
  const squares: { id: string; name: string; emoji: string }[] = [
    ...ordered.map((s) => ({ id: s.id, name: s.name, emoji: subjectEmoji(s.name) })),
    { id: "", name: "Libre", emoji: "🌱" },
  ];
  // Without a suggestion, « Libre » (as before D-118: no subject unless Revio has one to suggest).
  const [subjectId, setSubjectId] = useState<string>(lead && all.some((s) => s.id === lead) ? lead : "");
  const chosen = all.find((s) => s.id === subjectId) ?? null;
  const subjectIndex = Math.max(
    0,
    squares.findIndex((s) => s.id === subjectId),
  );
  const durationIndex = Math.max(
    0,
    DURATIONS.findIndex((d) => d.value === planned),
  );
  const duration = DURATIONS[durationIndex]!;
  const label = planned ? `Lancer ${duration.label}` : "Lancer le chrono libre";

  const wheel = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLDivElement>(null);
  const onWheelScroll = useSnapPicker(wheel, durationIndex, DURATIONS.length, ROW, "y", (i) =>
    setPlanned(DURATIONS[i]!.value),
  );
  const frame = useRef(0);
  const onWheelMove = () => {
    onWheelScroll();
    window.cancelAnimationFrame(frame.current);
    frame.current = window.requestAnimationFrame(() => paintWheel(wheel.current));
  };
  // After every render (a pick, the first paint): the look matches the scroll position.
  useLayoutEffect(() => paintWheel(wheel.current));
  const onSquareScroll = useSnapPicker(square, subjectIndex, squares.length, SQUARE, "x", (i) =>
    setSubjectId(squares[i]!.id),
  );
  const step = (by: number) =>
    setSubjectId(squares[(subjectIndex + by + squares.length) % squares.length]!.id);

  return (
    <section
      id="nouvelle-seance"
      aria-labelledby="start-title"
      className="relative scroll-mt-20 overflow-hidden rounded-[32px] bg-[radial-gradient(120%_80%_at_50%_0%,#167a4d_0%,#0b4a33_55%,#06281c_100%)] px-5 pt-5 pb-6 text-white shadow-[0_20px_40px_-20px_rgba(6,40,28,0.9)] sm:px-6"
    >
      <form
        className="relative"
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
        <div className="flex items-start justify-between gap-7">
          <div className="min-w-0 pt-1">
            <p className="text-sm font-semibold text-white/70">Réviser</p>
            <h2 id="start-title" className="font-heading text-xl leading-tight font-black tracking-[-0.02em]">
              Prêt à faire pousser un arbre&nbsp;?
            </h2>
          </div>

          {/* The small square of the subjects (D-118): swipe it sideways; the arrows do the same. */}
          <div className="relative mr-2 shrink-0" style={{ width: SQUARE, height: SQUARE }}>
            <div
              ref={square}
              role="radiogroup"
              aria-label="Quelle matière ?"
              onScroll={onSquareScroll}
              className="flex size-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overflow-y-hidden rounded-[22px] bg-white/12 ring-2 ring-white/30 has-focus-visible:ring-4 has-focus-visible:ring-revio-lime [&::-webkit-scrollbar]:hidden"
            >
              {squares.map((s) => (
                <label
                  key={s.id || "free"}
                  className="flex shrink-0 cursor-pointer snap-center flex-col items-center justify-center gap-0.5 px-1.5 pb-2 text-center"
                  style={{ width: SQUARE, height: SQUARE }}
                >
                  <input
                    type="radio"
                    name="subject"
                    value={s.id}
                    checked={subjectId === s.id}
                    onChange={() => setSubjectId(s.id)}
                    aria-label={s.id ? s.name : "Sans matière"}
                    className="sr-only"
                  />
                  <span aria-hidden className="text-[52px] leading-none">
                    {s.emoji}
                  </span>
                  <span aria-hidden className="w-full truncate font-heading text-base font-bold">
                    {s.name}
                  </span>
                </label>
              ))}
            </div>
            {squares.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Matière précédente"
                  className="absolute top-1/2 -left-3.5 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-[#0b4a33] text-white/85 ring-1 ring-white/30 outline-none focus-visible:ring-4 focus-visible:ring-revio-lime"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Matière suivante"
                  className="absolute top-1/2 -right-3.5 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-[#0b4a33] text-white/85 ring-1 ring-white/30 outline-none focus-visible:ring-4 focus-visible:ring-revio-lime"
                >
                  <ChevronRight className="size-4" aria-hidden />
                </button>
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center gap-1"
                >
                  {squares.map((s, i) => (
                    <i
                      key={s.id || "free"}
                      className={`h-1.5 rounded-full ${i === subjectIndex ? "w-3 bg-revio-lime" : "w-1.5 bg-white/40"}`}
                    />
                  ))}
                </span>
              </>
            )}
          </div>
        </div>

        <p className="mt-2 text-sm text-white/75" aria-live="polite">
          {chosen ? (
            <>
              Séance pour <strong className="font-heading text-white">{chosen.name}</strong>
              {chosen.id === suggestedId && " : la plus loin de ton objectif (convention Revio)."}
            </>
          ) : (
            "Séance sans matière : elle compte quand même pour ta forêt."
          )}
        </p>

        {/* The big number (D-118): scroll it, or tap a number above or below. */}
        <fieldset className="mt-4">
          <legend className="mx-auto text-center text-xs font-semibold tracking-wide text-white/60 uppercase">
            Combien de temps ?
          </legend>
          <div
            ref={wheel}
            onScroll={onWheelMove}
            className="relative mx-auto mt-1 w-full max-w-xs snap-y snap-mandatory [scrollbar-width:none] overflow-x-hidden overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:hidden"
            style={{ height: ROW * 3, paddingBlock: ROW }}
          >
            {DURATIONS.map((d, i) => {
              const on = i === durationIndex;
              return (
                <label
                  key={d.value || "free"}
                  className="flex cursor-pointer snap-center items-center justify-center rounded-3xl has-focus-visible:ring-4 has-focus-visible:ring-revio-lime"
                  style={{ height: ROW }}
                >
                  <input
                    type="radio"
                    name="plannedMinutes"
                    value={d.value}
                    checked={on}
                    onChange={() => setPlanned(d.value)}
                    aria-label={d.value ? d.label : "Chrono libre"}
                    className="sr-only"
                  />
                  <span
                    data-wheel-item
                    className={`font-heading leading-none font-black tracking-[-0.04em] will-change-transform ${
                      d.value ? "text-[88px]" : "text-[60px]"
                    } ${on ? "" : "[transform:scale(0.32)] opacity-35"}`}
                  >
                    {d.big}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-destructive"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          aria-label={pending ? "Démarrage…" : label}
          className="mx-auto mt-5 grid size-26 place-items-center rounded-full border-[3px] border-revio-lime text-revio-lime shadow-[0_0_0_10px_rgba(198,244,50,0.08)] transition-transform outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60 motion-safe:active:scale-95"
        >
          {pending ? (
            <Loader2 aria-hidden className="size-9 animate-spin" />
          ) : (
            <Play aria-hidden className="ml-1 size-10 fill-current" />
          )}
        </button>
        <p className="mt-3 text-center text-xs text-white/65" aria-live="polite">
          {harvestSentence(planned)}
        </p>

        <details className="group mt-4 rounded-3xl border border-white/15 bg-white/5">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 font-heading text-sm font-bold text-white/80 outline-none focus-visible:ring-4 focus-visible:ring-white/60">
            Options
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-3 border-t border-white/15 p-4 text-xs text-white/80">
            <p>
              Partage avec tes amis : {defaultShare ? "activé" : "désactivé"} dans{" "}
              <Link href="/profil#reglages" className="font-semibold underline underline-offset-4">
                tes réglages
              </Link>
              .
            </p>
            <p>
              Si tu arrêtes une séance prévue avant la fin, seul l&apos;arbre en cours meurt : ta forêt reste.
              Convention Revio.
            </p>
          </div>
        </details>
      </form>
    </section>
  );
}
