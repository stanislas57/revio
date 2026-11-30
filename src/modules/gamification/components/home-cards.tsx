import { Flame, Zap } from "lucide-react";
import { SquareTile } from "@/components/revio/square-tile";
import type { LevelProgress, StreakSummary } from "../contracts";

const nf = new Intl.NumberFormat("fr-FR");

/** Home: level, total XP and progress, as a small square of the sliding strip. Leads to the levels. */
export function HomeLevelCard({ level }: { level: LevelProgress }) {
  const percent = Math.floor(level.progress * 100);
  return (
    <SquareTile
      href="/profil#niveaux"
      label="Voir tous les niveaux"
      icon={Zap}
      title={`Niveau ${level.current.number} · ${level.current.name}`}
      value={`${nf.format(level.totalXp)} XP`}
      tone="lime"
      n={0}
      bar={{ percent, label: level.next ? `Progression vers ${level.next.name}` : "Niveau maximum" }}
      hint={
        level.next && level.xpUntilNextLevel !== null
          ? `Encore ${nf.format(level.xpUntilNextLevel)} XP pour atteindre ${level.next.name}.`
          : "Niveau maximum atteint."
      }
    />
  );
}

/** Home: current streak and record, as a small square. Leads to the profile. */
export function HomeStreakCard({ streak }: { streak: StreakSummary }) {
  const days = streak.currentDays;
  return (
    <SquareTile
      href="/profil"
      label="Voir ma série"
      icon={Flame}
      title="Série"
      value={`${days} jour${days > 1 ? "s" : ""}`}
      tone="blush"
      n={1}
      hint={`${streak.todayValidated ? "Aujourd'hui est validé." : "Révise 10 min pour valider aujourd'hui."} Record : ${streak.recordDays} jour${streak.recordDays > 1 ? "s" : ""}.`}
    />
  );
}
