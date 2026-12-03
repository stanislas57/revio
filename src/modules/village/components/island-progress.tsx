import Link from "next/link";
import { ProgressBar } from "@/modules/gamification/components/progress-bar";
import type { BuildingId } from "../domain/catalog";
import { islandProgress, nextStepText } from "../domain/progress";

/** The progression of the island: a bar (buildings built out of the total) and the next step, in words. */
export function IslandProgress({
  built,
  balance,
  showFocusLink = false,
}: {
  built: readonly BuildingId[];
  balance: number;
  /** A link to Focus under the next step: XP is what builds. */
  showFocusLink?: boolean;
}) {
  const p = islandProgress(built, balance);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-heading text-lg font-extrabold">
          {p.built} bâtiment{p.built > 1 ? "s" : ""} sur {p.total}
        </p>
        <span className="text-sm text-revio-text-readable tabular-nums">{p.percent} %</span>
      </div>
      <ProgressBar value={p.percent} label="Progression de ton île" />
      <p className="text-base">{nextStepText(p)}</p>
      {showFocusLink && !p.complete && !p.canBuildNext && (
        <Link
          href="/focus"
          className="inline-flex min-h-11 items-center font-semibold text-brand-text underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Lance une séance pour gagner de l&apos;XP
        </Link>
      )}
    </div>
  );
}
