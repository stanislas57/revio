import { cn } from "@/lib/utils";
import { nextTier, SIZE_NAMES, treeSize } from "../domain/forest";
import { TreeArt, treeLabel } from "./tree-art";

/** The tree of the running session: it grows with the time studied and says what comes next. */
export function GrowingTree({
  seconds,
  plannedMinutes,
  seed,
  className,
}: {
  seconds: number;
  plannedMinutes: number | null;
  /** Id of the session: the tree seen growing is the one planted. */
  seed: string;
  className?: string;
}) {
  const size = treeSize(seconds, plannedMinutes);
  const next = size === "big" ? null : nextTier(seconds);
  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <TreeArt
        size={size}
        seed={seed}
        label={`Ton arbre : ${treeLabel(size).toLowerCase()}`}
        className="h-24 w-auto"
      />
      <p className="text-sm font-semibold">
        {next
          ? `${SIZE_NAMES[next.size]} dans ${next.minutesLeft} min`
          : "Ton grand arbre est prêt à être planté"}
      </p>
    </div>
  );
}
