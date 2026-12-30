import { Sparkles } from "lucide-react";
import type { LevelProgress } from "../contracts";

const nf = new Intl.NumberFormat("fr-FR");

/**
 * Current level, total XP and progress to the next level. The bar goes from violet to blue (the home band, D-75),
 * fills in when it appears and a soft light runs along it; both stop with reduced motion. The figures say where the
 * user is in the level: XP earned in it, XP still needed and the next level.
 */
export function LevelCard({ level }: { level: LevelProgress }) {
  const percent = Math.floor(level.progress * 100);
  const levelSpan = level.next ? level.next.minXp - level.current.minXp : null;
  return (
    <section
      aria-labelledby="level-card-title"
      className="relative overflow-hidden [border-radius:30px_24px_32px_26px/26px_32px_24px_30px] border-[1.5px] border-revio-lilac-line bg-card p-5 shadow-sm"
    >
      <span
        aria-hidden
        className="absolute -top-12 -right-10 size-36 rounded-full bg-[linear-gradient(135deg,#137c58,#14806b)] opacity-15 blur-2xl"
      />
      <div className="relative flex items-center gap-4">
        <span
          aria-hidden
          className="grid size-14 shrink-0 place-items-center [border-radius:58%_42%_50%_50%/46%_56%_44%_54%] bg-[linear-gradient(135deg,#137c58,#14806b)] font-heading text-2xl font-extrabold text-white shadow-[0_8px_20px_rgba(27,159,122,0.3)]"
        >
          {level.current.number}
        </span>
        <div className="min-w-0 grow">
          <h2 id="level-card-title" className="font-heading text-xl font-extrabold">
            Niveau {level.current.number} · {level.current.name}
          </h2>
          <p className="flex items-center gap-1.5 text-sm text-revio-text-readable tabular-nums">
            <Sparkles aria-hidden className="size-4 text-brand-text" />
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
        className="relative mt-5 h-3.5 overflow-hidden rounded-pill bg-revio-lilac-line/60"
      >
        <div
          data-level-fill
          className="level-fill relative h-full overflow-hidden rounded-pill bg-[linear-gradient(90deg,#137c58,#14806b)]"
          style={{ width: `${percent}%` }}
        >
          <span aria-hidden className="level-sheen absolute inset-y-0 w-1/3" />
        </div>
      </div>

      <dl className="relative mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <div>
          <dt className="text-revio-text-readable">Dans ce niveau</dt>
          <dd className="font-heading font-bold tabular-nums">
            {levelSpan === null
              ? `${nf.format(level.xpIntoLevel)} XP`
              : `${nf.format(level.xpIntoLevel)} / ${nf.format(levelSpan)} XP`}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-revio-text-readable">
            {level.next ? `Avant ${level.next.name}` : "Niveau maximum"}
          </dt>
          <dd className="font-heading font-bold tabular-nums">
            {level.xpUntilNextLevel !== null
              ? `${nf.format(level.xpUntilNextLevel)} XP · ${percent} %`
              : "Atteint"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
