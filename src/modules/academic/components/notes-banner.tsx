import Link from "next/link";
import { CelebrateOnMount } from "@/components/revio/celebrate-on-mount";
import type { Dashboard } from "../domain/dashboard";
import { formatAverage1, formatDelta1 } from "../domain/format";
import type { Progress } from "../domain/notes-play";
import { nextMention } from "../domain/overview";
import { MiniCurve } from "./mini-curve";

/**
 * The first thing of « Mes notes » in variant B (D-90): the overall average, big, on the Revio gradient, the goal in a
 * bar, the gap and the next mention (passe de finition, D-133). The Revio convention is written once, at the foot of the page.
 */
export function NotesBanner({ dashboard, progress }: { dashboard: Dashboard; progress: Progress }) {
  const { overall, target, gap } = dashboard;
  const reached = target !== null && gap !== null && gap >= 0;
  const mention = nextMention(overall);
  return (
    <section
      aria-label="Ma moyenne générale"
      className="relative overflow-hidden rounded-[28px] bg-[image:var(--revio-card-average)] px-6 py-5 text-white shadow-[0_14px_32px_rgba(19,124,88,0.25)]"
    >
      <span aria-hidden className="absolute -top-10 -right-10 size-40 rounded-full bg-white/12" />
      <div className="relative">
        <p className="text-xs font-bold tracking-wider text-white/80 uppercase">Moyenne générale</p>
        {overall === null ? (
          <p className="mt-2 font-heading text-3xl font-black">Pas encore de note</p>
        ) : (
          <p className="mt-1 font-heading text-6xl leading-none font-black tabular-nums">
            {formatAverage1(overall)}
            <span className="text-xl font-semibold"> /20</span>
          </p>
        )}
        {target !== null && overall !== null && (
          // The way to the goal, as a bar: decorative, the gap is written under it.
          <span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-white/20">
            <span
              className="block h-full rounded-full bg-revio-lime"
              style={{ width: `${Math.min(100, (overall / target) * 100)}%` }}
            />
          </span>
        )}
        <p className="mt-2 text-sm text-white/90">
          {overall === null
            ? `Ajoute une note pour voir ta moyenne.${target !== null ? ` Objectif ${formatAverage1(target)}.` : ""}`
            : target === null
              ? null
              : reached
                ? `Objectif ${formatAverage1(target)} atteint`
                : `Il te manque ${formatAverage1(-(gap ?? 0))} pt pour ton objectif ${formatAverage1(target)}`}
          {mention && overall !== null && (
            <>
              {target !== null && " · "}
              Mention {mention.label} à {formatAverage1(mention.missing)} pt
            </>
          )}
        </p>
        <Link
          href="#target"
          className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-revio-lime underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-white"
        >
          {target === null ? "🎯 Choisir mon objectif" : "Modifier mon objectif"}
        </Link>
      </div>
      {reached && (
        // A reached goal is celebrated once per device and per target (D-78).
        <CelebrateOnMount
          kind="goal"
          onceKey={String(target)}
          remember="device"
          className="relative mt-3 inline-block"
        >
          <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">Objectif atteint 🎉</span>
        </CelebrateOnMount>
      )}
      {progress.points.length >= 2 && (
        <div className="relative mt-3 flex items-center gap-3">
          <MiniCurve values={progress.points.map((p) => p.average)} color="#ffffff" width={140} height={36} />
          <p className="text-sm">
            {progress.delta !== null && (
              <span className="mr-1 rounded-full bg-revio-lime px-2 py-0.5 font-bold text-revio-midnight">
                {formatDelta1(progress.delta)}
              </span>
            )}
            depuis septembre
          </p>
        </div>
      )}
    </section>
  );
}
