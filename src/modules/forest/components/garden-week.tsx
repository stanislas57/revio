import Link from "next/link";
import { formatMinutes } from "@/modules/focus/domain/format";
import { XP_RULES } from "@/modules/gamification/domain/xp";
import type { Tree } from "../domain/forest";
import { nextRare, weekGarden } from "../domain/garden";
import { TreeArt } from "./tree-art";

const weekday = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", timeZone: "UTC" });
const letter = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" });
const at = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * « Mon jardin » (variant B, D-92): this week's trees day by day, the hours of the week, and the next rare tree with
 * the streak still to go. Each day is written out for screen readers; the drawings are decorative.
 */
export function GardenWeek({
  trees,
  today,
  streakDays,
}: {
  trees: Tree[];
  today: string;
  streakDays: number;
}) {
  const garden = weekGarden(trees, today);
  const rare = nextRare(streakDays);
  return (
    <section aria-labelledby="garden-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="garden-title" className="font-heading text-xl font-extrabold">
            Mon jardin cette semaine
          </h2>
          <p className="text-sm text-revio-text-readable">
            {garden.trees === 0
              ? "Aucun arbre planté cette semaine pour l'instant."
              : `${garden.trees} arbre${garden.trees > 1 ? "s" : ""} · ${formatMinutes(garden.minutes)} de révision`}
          </p>
        </div>
        <Link
          href="/focus"
          className="inline-flex min-h-11 items-center rounded-full bg-[image:var(--revio-cta-gradient)] px-5 font-heading text-sm font-bold text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          Planter un arbre
        </Link>
      </div>
      <ol className="grid grid-cols-7 gap-1.5 sm:gap-2" aria-label="Les jours de la semaine">
        {garden.days.map((d) => (
          <li
            key={d.day}
            aria-current={d.isToday ? "date" : undefined}
            className={
              "flex min-h-28 flex-col items-center justify-between rounded-2xl p-1.5 text-center sm:p-2 " +
              (d.isToday
                ? "bg-brand-soft ring-2 ring-primary"
                : d.isFuture
                  ? "bg-muted/50"
                  : "bg-brand-soft/60")
            }
          >
            <span aria-hidden className="text-xs font-bold capitalize">
              {letter.format(at(d.day)).replace(".", "")}
            </span>
            <span aria-hidden className="flex flex-wrap items-end justify-center gap-0.5">
              {d.trees.slice(0, 3).map((t) => (
                <TreeArt
                  key={t.sessionId}
                  size={t.size}
                  species={t.species}
                  seed={t.sessionId}
                  className="h-7 w-auto"
                />
              ))}
              {d.trees.length > 3 && <span className="text-xs font-bold">+{d.trees.length - 3}</span>}
              {d.trees.length === 0 && <span className="text-lg opacity-40">·</span>}
            </span>
            <span aria-hidden className="text-[11px] tabular-nums">
              {d.minutes > 0 ? formatMinutes(d.minutes) : ""}
            </span>
            <span className="sr-only">
              {weekday.format(at(d.day))}
              {d.isToday ? " (aujourd'hui)" : ""} :{" "}
              {d.trees.length === 0
                ? "aucun arbre"
                : `${d.trees.length} arbre${d.trees.length > 1 ? "s" : ""}, ${formatMinutes(d.minutes)}`}
            </span>
          </li>
        ))}
      </ol>
      <p className="flex items-center gap-3 rounded-2xl bg-card p-3 text-sm ring-1 ring-revio-lilac-line">
        {rare ? (
          <>
            <TreeArt size="big" species={rare.species} className="h-12 w-auto shrink-0" />
            <span>
              <strong className="font-heading">Prochain arbre rare : {rare.name}</strong>
              <br />
              Encore {rare.daysLeft} jour{rare.daysLeft > 1 ? "s" : ""} de série (série de {rare.streakDays}{" "}
              jours). Révise au moins {XP_RULES.streakDayMinutes} min par jour.
            </span>
          </>
        ) : (
          <span>Tu as atteint la plus longue série : chaque arbre rare est à toi.</span>
        )}
      </p>
    </section>
  );
}
