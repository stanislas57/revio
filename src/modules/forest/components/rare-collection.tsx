import { RARE_SPECIES, SPECIES_NAMES, type Tree } from "../domain/forest";
import { TreeArt } from "./tree-art";

/** The three rare trees: those already in the forest, and what it takes to plant the others. */
export function RareCollection({ trees }: { trees: Tree[] }) {
  return (
    <section aria-labelledby="rare-title" className="space-y-3">
      <h2 id="rare-title" className="font-heading text-xl font-extrabold">
        Arbres rares
      </h2>
      <ul className="grid grid-cols-3 gap-2">
        {RARE_SPECIES.map(({ species, streakDays }) => {
          const count = trees.filter((t) => t.species === species).length;
          return (
            <li
              key={species}
              className="flex flex-col items-center rounded-3xl bg-brand-soft p-3 text-center"
            >
              <TreeArt
                size="big"
                species={species}
                className={count > 0 ? "h-20 w-auto" : "h-20 w-auto opacity-35 grayscale"}
              />
              <span className="font-heading text-sm font-bold">{SPECIES_NAMES[species]}</span>
              <span className="text-xs text-revio-text-readable">
                {count > 0 ? `${count} planté${count > 1 ? "s" : ""}` : `Série de ${streakDays} jours`}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
