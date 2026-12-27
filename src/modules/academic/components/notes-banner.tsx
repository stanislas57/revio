import Link from "next/link";
import { CelebrateOnMount } from "@/components/revio/celebrate-on-mount";
import type { Dashboard } from "../domain/dashboard";
import { formatAverage1, formatDelta1 } from "../domain/format";
import { encouragement, type Progress } from "../domain/notes-play";
import { nextMention } from "../domain/overview";
import { MiniCurve } from "./mini-curve";

/**
 * The first thing of « Mes notes » in variant B (D-90): the overall average, big, on the Revio gradient, the goal in a
 * lime badge and the progression since September. Only what the grades hold; Revio convention, written on the card.
 */
export function NotesBanner({ dashboard, progress }: { dashboard: Dashboard; progress: Progress }) {
  const { overall, target, gap } = dashboard;
  const reached = target !== null && gap !== null && gap >= 0;
  const mention = nextMention(overall);
  return (
    <section
      aria-label="Ma moyenne générale"
      className="relative overflow-hidden [border-radius:36px_28px_40px_32px/30px_38px_28px_36px] bg-[image:var(--revio-cta-gradient)] px-6 py-5 text-white shadow-[0_14px_32px_rgba(123,47,247,0.25)]"
    >
      <span aria-hidden className="absolute -top-10 -right-10 size-40 rounded-full bg-white/12" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Ma moyenne générale</p>
          <p className="font-heading text-6xl leading-none font-black tabular-nums">
            {overall === null ? "—" : formatAverage1(overall)}
            <span className="text-xl font-semibold"> /20</span>
          </p>
          <p className="mt-1 text-sm">{encouragement(overall, target)}</p>
          {mention && (
            <p className="text-sm">
              Mention {mention.label} à {formatAverage1(mention.missing)} pt
            </p>
          )}
        </div>
        <Link
          href="#target"
          className="rounded-2xl bg-revio-lime px-4 py-2 text-revio-midnight outline-none focus-visible:ring-[3px] focus-visible:ring-white"
        >
          <span className="block text-xs font-semibold">
            {target === null ? "Pas d'objectif" : "Objectif"}
          </span>
          <span className="block font-heading text-2xl font-black tabular-nums">
            <span aria-hidden>🎯 </span>
            {target === null ? "Choisir" : formatAverage1(target)}
          </span>
          <span className="sr-only"> : modifier mon objectif</span>
        </Link>
      </div>
      {reached ? (
        // A reached goal is celebrated once per device and per target (D-78).
        <CelebrateOnMount
          kind="goal"
          onceKey={String(target)}
          remember="device"
          className="relative mt-3 inline-block"
        >
          <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">Objectif atteint 🎉</span>
        </CelebrateOnMount>
      ) : (
        target !== null &&
        gap !== null && (
          <p className="relative mt-3 text-sm font-semibold">Il te manque {formatAverage1(-gap)} pt</p>
        )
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
      <p className="relative mt-3 text-xs">Convention Revio, pas la règle officielle de ton établissement.</p>
    </section>
  );
}
