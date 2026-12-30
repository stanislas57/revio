import { cn } from "@/lib/utils";
import { GROWTH_STAGES, growthProgress, nextTier, SIZE_NAMES, treeSize } from "../domain/forest";
import { TreeArt, treeLabel } from "./tree-art";

/**
 * The tree of the running session: it grows through four stages (Graine → Pousse → Arbuste → Arbre, D-70 thresholds),
 * each change of stage pops in, and a small track shows the four stages and the way to the next one. `xp` adds the
 * session's XP estimate (the official total is computed by the database at the end).
 */
export function GrowingTree({
  seconds,
  plannedMinutes,
  seed,
  xp,
  tone = "light",
  ring,
  className,
}: {
  seconds: number;
  plannedMinutes: number | null;
  /** Id of the session: the tree seen growing is the one planted. */
  seed: string;
  /** XP estimate so far, shown as indicative when given. */
  xp?: number;
  /** "dark" on the full-screen gradient. */
  tone?: "light" | "dark";
  /** Share of the planned time done (0..1): draws a lime ring around the tree (« Revio idéal », D-128). */
  ring?: number | null;
  className?: string;
}) {
  const size = treeSize(seconds, plannedMinutes);
  const next = size === "big" ? null : nextTier(seconds);
  const { stage, toNext } = growthProgress(seconds, plannedMinutes);
  const dark = tone === "dark";
  return (
    <div className={cn("flex w-full max-w-xs flex-col items-center gap-2", className)}>
      {/* A new key on each stage replays the pop-in (off with reduced motion). */}
      <div
        key={size ?? "seed"}
        className="animate-in duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] zoom-in-75 fade-in motion-reduce:animate-none motion-reduce:transition-none"
      >
        {ring === undefined || ring === null ? (
          <TreeArt
            size={size}
            seed={seed}
            label={`Ton arbre : ${treeLabel(size).toLowerCase()}`}
            className="h-24 w-auto"
          />
        ) : (
          <div
            data-session-ring
            className="grid size-48 place-items-center rounded-full p-2.5 sm:size-56"
            style={{
              background: `conic-gradient(#aef368 ${Math.round(Math.min(1, Math.max(0, ring)) * 360)}deg, rgba(255,255,255,0.16) 0)`,
            }}
          >
            <div className="grid size-full place-items-center rounded-full bg-[#0c4a43] shadow-[inset_0_0_30px_rgba(0,0,0,0.25)]">
              <TreeArt
                size={size}
                seed={seed}
                label={`Ton arbre : ${treeLabel(size).toLowerCase()}`}
                className="h-28 w-auto sm:h-32"
              />
            </div>
          </div>
        )}
      </div>
      <p className="text-sm font-semibold">
        {next ? `${SIZE_NAMES[next.size]} dans ${next.minutesLeft} min` : "Ton arbre est prêt à être planté"}
      </p>
      <ol aria-label="Croissance de ton arbre" className="grid w-full grid-cols-4 gap-1.5">
        {GROWTH_STAGES.map((s, i) => {
          const fill = i < stage ? 1 : i === stage ? 1 : i === stage + 1 ? (toNext ?? 0) : 0;
          return (
            <li
              key={s.name}
              aria-current={i === stage ? "step" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 text-xs",
                i <= stage ? "font-bold" : dark ? "text-white/85" : "text-muted-foreground",
              )}
            >
              <span
                aria-hidden
                className={cn("h-1.5 w-full overflow-hidden rounded-full", dark ? "bg-white/25" : "bg-muted")}
              >
                <span
                  className="block h-full rounded-full bg-[linear-gradient(90deg,#16a34a,#84cc16)] transition-[width] duration-700 ease-out motion-reduce:transition-none"
                  style={{ width: `${Math.round(fill * 100)}%` }}
                />
              </span>
              {s.name}
            </li>
          );
        })}
      </ol>
      {xp !== undefined && (
        <p className={cn("text-xs tabular-nums", dark ? "text-white" : "text-muted-foreground")}>
          ≈ +{xp} XP pour l&apos;instant (estimation, le total officiel arrive à la fin)
        </p>
      )}
    </div>
  );
}
