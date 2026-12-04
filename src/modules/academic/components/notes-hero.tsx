import Link from "next/link";
import { CelebrateOnMount } from "@/components/revio/celebrate-on-mount";
import type { Dashboard } from "../domain/dashboard";
import { formatAverage, formatAverage1, formatDelta1 } from "../domain/format";
import { nextMention, type Trend } from "../domain/overview";
import { Sparkline } from "./sparkline";

const monthName = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" });

/**
 * The overall average, the design's first card: Deep Violet, the trend line, the move since the start of the month
 * and the distance to the next mention (bac landmarks, a convention). Only what the grades hold. The whole card leads
 * to « Matières et notes » (every subject); « Modifier mon objectif » stays a link of its own above it.
 */
export function AverageCard({ dashboard, trend }: { dashboard: Dashboard; trend: Trend }) {
  const { overall, target, gap, gradeCount } = dashboard;
  const mention = nextMention(overall);
  return (
    <div
      role="group"
      aria-label="Moyenne générale"
      className="group relative flex items-center gap-4 overflow-hidden [border-radius:40px_30px_36px_44px/34px_42px_30px_38px] bg-revio-deep px-[22px] py-5 text-white transition-[transform,box-shadow] duration-200 has-[a[data-card-link]:hover]:-translate-y-0.5 has-[a[data-card-link]:hover]:shadow-[0_16px_34px_rgba(51,42,143,0.35)] motion-reduce:transition-none motion-reduce:has-[a[data-card-link]:hover]:translate-y-0"
    >
      <span aria-hidden className="absolute -right-6 -bottom-10 size-28 rounded-full bg-white/8" />
      <Link
        href="/notes/matieres"
        data-card-link
        className="absolute inset-0 z-0 rounded-[inherit] outline-none focus-visible:ring-[3px] focus-visible:ring-white/70 focus-visible:ring-inset"
      >
        <span className="sr-only">Voir mes matières et notes</span>
      </Link>
      <div className="pointer-events-none relative flex min-w-0 grow flex-col gap-1">
        <span className="text-xs tracking-[0.06em] text-revio-deep-text uppercase">Moyenne générale</span>
        <span className="font-heading text-[50px] leading-none font-bold tabular-nums">
          {overall === null ? "—" : formatAverage1(overall)}
          <span className="text-lg font-medium text-revio-deep-text"> /20</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-revio-deep-text">
          {trend.delta !== null && (
            <>
              <span className="rounded-full bg-revio-lime px-2 py-0.5 font-bold text-revio-midnight">
                {formatDelta1(trend.delta)}
              </span>
              <span>depuis le 1er {monthName.format(new Date(`${trend.since}T00:00:00Z`))}</span>
            </>
          )}
          {mention && (
            <span>
              {trend.delta !== null && "· "}Mention {mention.label} à {formatAverage1(mention.missing)} pt
            </span>
          )}
          {gradeCount === 0 && <span>Ajoute une première note.</span>}
          {gradeCount > 0 && trend.delta === null && !mention && (
            <span>{gradeCount} notes prises en compte</span>
          )}
        </span>
        {target !== null && gap !== null && gap >= 0 ? (
          // A reached goal is celebrated once per device and per target (D-78).
          <CelebrateOnMount kind="goal" onceKey={String(target)} remember="device" className="self-start">
            <span className="text-[13px] font-semibold text-white">
              Objectif {formatAverage1(target)} atteint
            </span>
          </CelebrateOnMount>
        ) : (
          target !== null && (
            <span className="text-[13px] text-revio-deep-text">
              {gap === null
                ? `Objectif ${formatAverage(target)}`
                : `Objectif ${formatAverage1(target)} : il manque ${formatAverage1(-gap)} pt`}
            </span>
          )
        )}
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link
            href="#target"
            className="pointer-events-auto relative z-10 mt-0.5 min-h-6 self-start rounded text-xs font-semibold text-white underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-white/70"
          >
            Modifier mon objectif
          </Link>
          <span className="text-[11px] text-revio-deep-text">Convention de calcul Revio</span>
        </span>
      </div>
      <span className="pointer-events-none relative">
        <Sparkline points={trend.points} />
      </span>
    </div>
  );
}
