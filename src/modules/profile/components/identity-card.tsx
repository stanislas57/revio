import type { LevelProgress } from "@/modules/gamification/contracts";

const nf = new Intl.NumberFormat("fr-FR");

/**
 * The top of Profil (passe de finition, D-136): who I am and where I stand, in one card — the initials, the username,
 * the level, the XP bar to the next level and the streak. The level lives here only (it left Forêt, D-134).
 */
export function IdentityCard({
  username,
  displayName,
  level,
  streakDays,
}: {
  username: string | null;
  displayName: string;
  level: LevelProgress;
  streakDays: number;
}) {
  const name = username ?? (displayName || "Toi");
  const initials =
    name
      .replace(/[^\p{L}\p{N}]/gu, "")
      .slice(0, 2)
      .toUpperCase() || "?";
  const percent = Math.floor(level.progress * 100);
  const span = level.next ? level.next.minXp - level.current.minXp : null;
  return (
    <section
      aria-labelledby="level-card-title"
      className="relative space-y-4 overflow-hidden rounded-[30px] bg-[radial-gradient(120%_90%_at_20%_0%,#14806b_0%,#0b4c46_60%,#073a36_100%)] p-5 text-white shadow-[0_20px_40px_-22px_rgba(6,39,37,0.9)]"
    >
      <span
        aria-hidden
        className="absolute -top-16 -right-12 size-44 rounded-full bg-[#aef368]/10 blur-2xl"
      />
      <div className="relative flex items-center gap-4">
        <span
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-full bg-[#e6f6ef] font-heading text-xl font-black text-[#0b4c46]"
        >
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate font-heading text-2xl font-extrabold">{name}</p>
          <h2 id="level-card-title" className="text-sm text-[#d9f0e9]">
            Niveau {level.current.number} · {level.current.name}
          </h2>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label={level.next ? `Progression vers ${level.next.name}` : "Niveau maximum"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="relative h-2.5 overflow-hidden rounded-full bg-white/15"
      >
        <div
          data-level-fill
          className="level-fill h-full rounded-full bg-[linear-gradient(90deg,#5fc23a,#aef368)]"
          style={{ width: `${Math.max(percent, 2)}%` }}
        />
      </div>
      <div className="relative flex items-baseline justify-between gap-3 text-sm">
        <p className="tabular-nums">
          {span !== null && level.next
            ? `${nf.format(level.xpIntoLevel)} / ${nf.format(span)} XP avant ${level.next.name}`
            : "Niveau maximum atteint"}
          <span className="sr-only"> · {nf.format(level.totalXp)} XP au total</span>
        </p>
        <p className="shrink-0 font-heading font-extrabold text-[#ffb59c]">
          <span aria-hidden>🔥 </span>
          {streakDays} jour{streakDays > 1 ? "s" : ""}
          <span className="sr-only"> de série</span>
        </p>
      </div>
    </section>
  );
}
