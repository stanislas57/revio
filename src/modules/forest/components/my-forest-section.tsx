import Link from "next/link";
import { Sparkles } from "lucide-react";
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

const nf = new Intl.NumberFormat("fr-FR");

/**
 * « Ma forêt » on the Forêt tab (D-122, before at the bottom of « Réviser »), in the « Forêt marine » colours (D-121,
 * D-123): one deep sea-green card with the forest itself first (the owner drags the trees there, D-116), then the level
 * in a lime ring with its bar, then four small figures. `trees` or `progress` null means it could not be read: the card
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
  const level = progress?.level ?? null;
  const percent = level ? Math.floor(level.progress * 100) : 0;
  const levelSpan = level?.next ? level.next.minXp - level.current.minXp : null;
  const figures = progress
    ? [
        { icon: "🌳", label: "Arbres plantés", value: trees ? String(trees.length) : "—" },
        { icon: "🔥", label: "Série", value: `${days} jour${days > 1 ? "s" : ""}` },
        { icon: "⏱️", label: "Temps révisé", value: formatMinutes(progress.totalMinutes) },
        { icon: "✅", label: "Séances", value: String(progress.sessionsCount) },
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
        <h2 id="my-forest-title" className="font-heading text-2xl font-extrabold">
          Ma forêt
        </h2>
        {editable && trees && trees.length > 0 && (
          <p className="text-xs text-[#bfe3d7]">Appuie sur un arbre et glisse-le</p>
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

      {level ? (
        <section aria-labelledby="forest-level-title" className="relative space-y-3 px-1">
          <div className="flex items-center gap-4">
            <span
              aria-hidden
              className="grid size-16 shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(#aef368 ${percent * 3.6}deg, rgba(255,255,255,0.14) 0deg)`,
              }}
            >
              <span className="grid size-[52px] place-items-center rounded-full bg-[#0b4c46] font-heading text-2xl font-black text-[#aef368]">
                {level.current.number}
              </span>
            </span>
            <div className="min-w-0 grow">
              <h3 id="forest-level-title" className="font-heading text-lg font-extrabold">
                Niveau {level.current.number} · {level.current.name}
              </h3>
              <p className="flex items-center gap-1.5 text-sm text-[#bfe3d7] tabular-nums">
                <Sparkles aria-hidden className="size-4 text-[#aef368]" />
                {nf.format(level.totalXp)} XP au total
              </p>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label={level.next ? `Progression vers ${level.next.name}` : "Niveau maximum"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-2.5 overflow-hidden rounded-full bg-white/14"
          >
            <div
              data-level-fill
              className="level-fill h-full rounded-full bg-[linear-gradient(90deg,#1b9f7a,#aef368)]"
              style={{ width: `${percent}%` }}
            />
          </div>
          <dl className="flex justify-between gap-4 text-sm">
            <div>
              <dt className="text-[#bfe3d7]">Dans ce niveau</dt>
              <dd className="font-heading font-bold tabular-nums">
                {levelSpan === null
                  ? `${nf.format(level.xpIntoLevel)} XP`
                  : `${nf.format(level.xpIntoLevel)} / ${nf.format(levelSpan)} XP`}
              </dd>
            </div>
            <div className="text-right">
              <dt className="text-[#bfe3d7]">{level.next ? `Avant ${level.next.name}` : "Niveau maximum"}</dt>
              <dd className="font-heading font-bold tabular-nums">
                {level.xpUntilNextLevel !== null
                  ? `${nf.format(level.xpUntilNextLevel)} XP · ${percent} %`
                  : "Atteint"}
              </dd>
            </div>
          </dl>
        </section>
      ) : (
        <p className="relative px-1 text-base text-[#d9f0e9]">
          Ta progression n&apos;est pas disponible pour l&apos;instant. Rien n&apos;est perdu.
        </p>
      )}

      {figures.length > 0 && (
        <dl className="relative grid grid-cols-2 gap-2 lg:grid-cols-4">
          {figures.map((f) => (
            <div
              key={f.label}
              className="flex items-center gap-2.5 rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10"
            >
              <span aria-hidden className="text-xl">
                {f.icon}
              </span>
              <div className="min-w-0">
                <dt className="truncate text-xs text-[#bfe3d7]">{f.label}</dt>
                <dd className="font-heading text-base font-extrabold tabular-nums">{f.value}</dd>
              </div>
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
