import { RARE_SPECIES, SIZE_NAMES, SPECIES_NAMES, TREE_TIERS } from "../domain/forest";
import { TreeArt } from "./tree-art";

/** How the forest grows, told with the thresholds of the rules themselves (D-70, a Revio convention). */
export function ForestPrinciple() {
  return (
    <section
      aria-labelledby="principle-title"
      className="space-y-4 [border-radius:30px_26px_32px_28px/26px_32px_28px_30px] bg-brand-soft p-5"
    >
      <div className="space-y-1">
        <h2 id="principle-title" className="font-heading text-xl font-extrabold">
          Le principe de la forêt
        </h2>
        <p className="text-base text-revio-text-readable">
          Chaque séance terminée plante un arbre. Plus tu révises longtemps, plus il est grand.
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {TREE_TIERS.map((tier) => (
          <li key={tier.size} className="flex flex-col items-center rounded-3xl bg-card p-3 text-center">
            <TreeArt size={tier.size} className="h-20 w-auto" />
            <span className="font-heading text-sm font-bold">{SIZE_NAMES[tier.size]}</span>
            <span className="text-xs text-revio-text-readable">dès {tier.minutes} min</span>
          </li>
        ))}
      </ul>
      <ul className="list-disc space-y-1 pl-5 text-sm text-revio-text-readable">
        <li>
          Si tu arrêtes une séance prévue avant la fin, seul l&apos;arbre en cours meurt. Ta forêt reste. Le
          chrono libre, lui, se termine quand tu veux.
        </li>
        <li>
          Arbres rares avec ta série :{" "}
          {RARE_SPECIES.map((r) => `${SPECIES_NAMES[r.species].toLowerCase()} au jour ${r.streakDays}`).join(
            ", ",
          )}
          .
        </li>
        <li>Toi seul peux voir ta forêt. Ces règles sont une convention Revio.</li>
      </ul>
    </section>
  );
}
