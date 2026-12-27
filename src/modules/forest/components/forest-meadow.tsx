import { formatMinutes } from "@/modules/focus/domain/format";
import { SIZE_NAMES, SPECIES_NAMES, type Tree } from "../domain/forest";
import { rareStatus, weekGarden, weekGoalMinutes } from "../domain/garden";
import { TreeArt } from "./tree-art";

/** The forest card shows at most this many trees: the most recent ones, the rest counted. */
const SHOWN = 24;

/**
 * « Ma forêt » of the phone mockup (D-94): the trees on a meadow, the time of the week against the week goal, and the
 * three rare trees with what is left to plant them. Each tree is named for screen readers; Revio convention.
 */
export function ForestMeadow({
  trees,
  today,
  streakDays,
  dailyGoalMinutes,
}: {
  trees: Tree[];
  today: string;
  streakDays: number;
  dailyGoalMinutes: number;
}) {
  const shown = trees.slice(-SHOWN);
  const hidden = trees.length - shown.length;
  const week = weekGarden(trees, today);
  const goal = weekGoalMinutes(dailyGoalMinutes);
  const pct = goal > 0 ? Math.min(100, Math.round((week.minutes / goal) * 100)) : 0;
  return (
    <section
      aria-labelledby="forest-card-title"
      className="space-y-4 rounded-[28px] border border-revio-lilac-line bg-card p-5 shadow-[0_10px_30px_-18px_rgba(51,42,143,0.35)]"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="forest-card-title" className="font-heading text-xl font-black">
          Ma forêt
        </h2>
        <span className="text-sm font-semibold text-brand-text">
          {trees.length} arbre{trees.length > 1 ? "s" : ""}
        </span>
      </div>
      <ul
        aria-label={`Mes ${trees.length} arbres`}
        className="grid grid-cols-4 gap-2 rounded-[24px] bg-[linear-gradient(180deg,#e8f8c8_0%,#cdeb8f_100%)] p-3 sm:grid-cols-6 lg:grid-cols-8 dark:bg-[linear-gradient(180deg,#22361a_0%,#1a2b12_100%)]"
      >
        {shown.map((t) => (
          <li
            key={t.sessionId}
            className="flex aspect-square items-center justify-center rounded-2xl bg-white/45 p-1.5 dark:bg-white/10"
          >
            <TreeArt size={t.size} species={t.species} seed={t.sessionId} className="h-full w-auto" />
            <span className="sr-only">
              {t.species === "oak" ? SIZE_NAMES[t.size] : SPECIES_NAMES[t.species]}
              {t.subjectName ? `, ${t.subjectName}` : ""}
            </span>
          </li>
        ))}
        {hidden > 0 && (
          <li className="flex aspect-square items-center justify-center rounded-2xl bg-white/45 font-heading text-sm font-bold text-revio-midnight dark:bg-white/10 dark:text-white">
            +{hidden}
          </li>
        )}
      </ul>
      <div className="space-y-1.5">
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="font-semibold">Cette semaine</span>
          <span className="text-revio-text-readable">
            {formatMinutes(week.minutes)}
            {goal > 0 && ` sur ${formatMinutes(goal)}`}
          </span>
        </div>
        {goal > 0 && (
          <div
            role="progressbar"
            aria-label="Temps révisé cette semaine, sur l'objectif de la semaine"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 overflow-hidden rounded-full bg-revio-lilac-line"
          >
            <div
              className="h-full rounded-full bg-[#5f8a00] dark:bg-revio-lime"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">
          Arbres rares (avec ta série de {streakDays} jour{streakDays > 1 ? "s" : ""})
        </h3>
        <ul className="grid grid-cols-3 gap-2">
          {rareStatus(trees, streakDays).map((r) => (
            <li
              key={r.species}
              className="flex flex-col items-center gap-1 rounded-2xl bg-brand-soft p-2 text-center"
            >
              <TreeArt
                size="big"
                species={r.species}
                className={r.planted > 0 ? "h-12 w-auto" : "h-12 w-auto opacity-40 grayscale"}
              />
              <span className="text-xs font-semibold">{r.name}</span>
              <span className="text-[11px] text-revio-text-readable">
                {r.planted > 0
                  ? `${r.planted} planté${r.planted > 1 ? "s" : ""}`
                  : r.daysLeft === 0
                    ? "au prochain arbre"
                    : `encore ${r.daysLeft} j`}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-revio-text-readable">
        Toi seul vois ta forêt. Règles des arbres et objectif de la semaine (objectif du jour × 7) :
        convention Revio.
      </p>
    </section>
  );
}
