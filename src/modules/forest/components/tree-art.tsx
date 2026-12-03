import { SIZE_NAMES, SPECIES_NAMES, type Species, type TreeSize } from "../domain/forest";
import { TreeShape } from "./tree-shape";

export function treeLabel(size: TreeSize | null, species: Species = "oak"): string {
  if (!size) return "Graine en terre";
  return species === "oak" ? SIZE_NAMES[size] : `${SIZE_NAMES[size]} · ${SPECIES_NAMES[species]}`;
}

/**
 * One tree drawn in code (no image to download), on its own. Decorative by default: give `label` when the drawing is the
 * only way to know what it shows.
 */
export function TreeArt({
  size,
  species = "oak",
  seed,
  label,
  className,
}: {
  size: TreeSize | null;
  species?: Species;
  /** Id of the session: gives the tree its shape and its green. */
  seed?: string;
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="-32 -82 64 90"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-size={size ?? "seed"}
      data-species={species}
    >
      <TreeShape size={size} species={species} seed={seed} />
    </svg>
  );
}
