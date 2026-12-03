import { formatMinutes } from "@/modules/focus/domain/format";
import { groupByMonth, type Tree } from "../domain/forest";
import { dayName, monthName } from "./dates";
import { TreeArt, treeLabel } from "./tree-art";

/** Every tree, grouped by month. A tree opens on its date, its duration and its subject (private to the owner). */
export function ForestView({ trees }: { trees: Tree[] }) {
  return (
    <div className="space-y-8">
      {groupByMonth(trees).map((group) => (
        <section key={group.month} aria-labelledby={`forest-${group.month}`} className="space-y-3">
          <h2
            id={`forest-${group.month}`}
            className="font-heading text-xl font-extrabold first-letter:uppercase"
          >
            {monthName(group.month)}
          </h2>
          <ul className="grid grid-cols-3 items-start gap-2 [border-radius:30px_26px_32px_28px/26px_32px_28px_30px] bg-brand-soft p-3 sm:grid-cols-5 lg:grid-cols-7">
            {group.trees.map((tree) => (
              <li key={tree.sessionId}>
                <details name="tree" className="group rounded-2xl open:bg-card">
                  <summary className="flex min-h-11 cursor-pointer list-none justify-center rounded-2xl p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
                    <TreeArt
                      size={tree.size}
                      species={tree.species}
                      seed={tree.sessionId}
                      className="h-20 w-auto"
                    />
                    <span className="sr-only">
                      {treeLabel(tree.size, tree.species)}, {dayName(tree.day)}
                    </span>
                  </summary>
                  <p className="px-1 pb-2 text-center text-xs text-revio-text-readable">
                    <span className="block font-semibold text-foreground">
                      {treeLabel(tree.size, tree.species)}
                    </span>
                    {dayName(tree.day)} · {formatMinutes(tree.minutes)}
                    <span className="block">{tree.subjectName ?? "Révision"}</span>
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
