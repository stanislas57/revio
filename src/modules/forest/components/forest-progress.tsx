import Link from "next/link";
import { ProgressBar } from "@/modules/gamification/components/progress-bar";
import { bonusText, forestProgress, nextStepText } from "../domain/progress";

/** The progression of the forest: a bar (trees planted out of 25), the bonus they pay and the next step, in words. */
export function ForestProgress({
  trees,
  balance,
  showFocusLink = false,
}: {
  trees: readonly { cost: number }[];
  balance: number;
  /** A link to Focus under the next step: XP is what plants. */
  showFocusLink?: boolean;
}) {
  const p = forestProgress(trees, balance);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-heading text-lg font-extrabold">
          {p.trees} arbre{p.trees > 1 ? "s" : ""} sur {p.total}
        </p>
        <span className="text-sm text-revio-text-readable tabular-nums">{p.percent} %</span>
      </div>
      <ProgressBar value={p.percent} label="Progression de ta forêt" />
      <p className="text-base font-semibold">{bonusText(p)}</p>
      {p.toNextBonus !== null && p.bonusPct > 0 && (
        <p className="text-sm text-revio-text-readable">Encore {p.toNextBonus} XP plantés pour +1 %.</p>
      )}
      <p className="text-base">{nextStepText(p)}</p>
      {showFocusLink && !p.full && !p.canPlant && (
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
