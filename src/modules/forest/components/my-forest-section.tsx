import Link from "next/link";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { LevelProgress } from "@/modules/gamification/contracts";
import type { Tree } from "../domain/forest";
import { ForestScene } from "./forest-scene";

export type ForestProgress = {
  level: LevelProgress;
  streakDays: number;
  totalMinutes: number;
  sessionsCount: number;
};

/**
 * « Ma forêt » on the Forêt tab (D-122, before at the bottom of « Réviser »), in the « Forêt marine » colours (D-121,
 * D-123): one deep sea-green card with the forest itself (the owner drags the trees there, D-116), then three figures
 * on one line (D-134). `trees` or `progress` null means it could not be read: the card
 * says so, and nothing is lost.
 */
export function MyForestSection({
  trees,
  progress,
  spots,
  editable = false,
  showLink = true,
}: {
  trees: Tree[] | null;
  progress: ForestProgress | null;
  /** Where the owner arranged the trees on « Ma forêt » (D-116). */
  spots?: Record<string, { x: number; y: number }>;
  /** The owner can drag the trees (on the Forêt tab). */
  editable?: boolean;
  /** « Voir toute ma forêt »: not on the Forêt tab itself. */
  showLink?: boolean;
}) {
  const days = progress?.streakDays ?? 0;
  const count = trees?.length ?? null;
  const figures = progress
    ? [
        {
          label: count === 1 ? "arbre" : "arbres",
          value: count === null ? "—" : String(count),
          tone: "",
        },
        { label: "série", value: `${days} j`, tone: "text-[#e8664a]" },
        { label: "révisées", value: formatMinutes(progress.totalMinutes), tone: "" },
      ]
    : [];
  return (
    <section
      aria-labelledby="my-forest-title"
      className="relative space-y-5 overflow-hidden rounded-[32px] bg-[radial-gradient(120%_80%_at_50%_0%,#14806b_0%,#0b4c46_55%,#062725_100%)] p-4 text-white shadow-[0_20px_40px_-20px_rgba(6,39,37,0.9)] sm:p-6"
    >
      <span
        aria-hidden
        className="absolute -top-20 -right-16 size-56 rounded-full bg-[#aef368]/10 blur-2xl"
      />
      <div className="relative flex items-baseline justify-between gap-3 px-1">
        {/* The tab already says « Forêt »: the title is for screen readers (D-134). */}
        <h2 id="my-forest-title" className="sr-only">
          Ma forêt
        </h2>
        {editable && trees && trees.length > 0 && (
          <p className="text-xs text-[#bfe3d7]">Appuie sur un arbre et glisse-le · toi seul la vois</p>
        )}
      </div>

      {trees === null ? (
        <p className="relative px-1 text-base text-[#d9f0e9]">
          Ta forêt n&apos;est pas disponible pour l&apos;instant. Rien n&apos;est perdu.
        </p>
      ) : (
        <div className="relative rounded-[26px] bg-white/8 p-1.5 ring-1 ring-white/15">
          <ForestScene trees={trees} spots={spots} editable={editable} />
          {trees.length === 0 && (
            <p className="px-3 pt-2 pb-1 text-center text-base text-[#d9f0e9]">
              Ta clairière attend son premier arbre : révise 10 minutes.
            </p>
          )}
        </div>
      )}

      {!progress && (
        <p className="relative px-1 text-base text-[#d9f0e9]">
          Tes chiffres ne sont pas disponibles pour l&apos;instant. Rien n&apos;est perdu.
        </p>
      )}
      {progress && (
        // Three figures on one line (passe de finition, D-134). The level and the XP are on Profil.
        <dl className="relative grid grid-cols-3 gap-2 rounded-[22px] bg-white px-2 py-3 text-center text-revio-midnight">
          {figures.map((f) => (
            <div key={f.label}>
              <dd className={`font-heading text-xl font-extrabold tabular-nums ${f.tone}`}>{f.value}</dd>
              <dt className="text-xs text-revio-text-readable">{f.label}</dt>
            </div>
          ))}
        </dl>
      )}

      {showLink && (
        <Link
          href="/profil/foret"
          className="relative flex min-h-11 w-full items-center justify-center rounded-full bg-[#aef368] font-heading text-sm font-black text-[#0a3734] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
        >
          Voir toute ma forêt
        </Link>
      )}
    </section>
  );
}
