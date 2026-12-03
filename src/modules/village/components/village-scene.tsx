import { BUILDINGS, type BuildingId } from "../domain/catalog";
import { BUILDING_CELLS, cellCenter, paintOrder, TILE } from "../domain/layout";

const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x},${y}`).join(" ");

/** A diamond (the top of a cell, or of a box) centred on (x, y). */
const diamond = (x: number, y: number, hw: number, hh: number) =>
  poly([
    [x, y - hh],
    [x + hw, y],
    [x, y + hh],
    [x - hw, y],
  ]);

/**
 * A box in isometric view: top, left and right faces. `y` is the centre of its footprint on the ground.
 * Faces use three tones of the same colour so the volume reads in light and dark mode.
 */
function Box({
  x,
  y,
  hw,
  hh,
  height,
  top,
  left,
  right,
}: {
  x: number;
  y: number;
  hw: number;
  hh: number;
  height: number;
  top: string;
  left: string;
  right: string;
}) {
  const t = y - height;
  return (
    <g>
      <polygon
        points={poly([
          [x - hw, y],
          [x, y + hh],
          [x, t + hh],
          [x - hw, t],
        ])}
        className={left}
      />
      <polygon
        points={poly([
          [x + hw, y],
          [x, y + hh],
          [x, t + hh],
          [x + hw, t],
        ])}
        className={right}
      />
      <polygon points={diamond(x, t, hw, hh)} className={top} />
    </g>
  );
}

function BuildingArt({ id, x, y }: { id: BuildingId; x: number; y: number }) {
  switch (id) {
    case "cabin":
      return (
        <g>
          <Box
            x={x}
            y={y}
            hw={26}
            hh={13}
            height={22}
            top="fill-revio-blush"
            left="fill-revio-lilac"
            right="fill-brand-soft"
          />
          {/* roof: a ridge above the box */}
          <polygon
            points={poly([
              [x - 30, y - 22],
              [x, y - 22 + 15],
              [x, y - 52],
            ])}
            className="fill-primary"
          />
          <polygon
            points={poly([
              [x + 30, y - 22],
              [x, y - 22 + 15],
              [x, y - 52],
            ])}
            className="fill-revio-deep"
          />
          <rect x={x + 6} y={y - 16} width={8} height={12} rx={2} className="fill-revio-deep" />
        </g>
      );
    case "workshop":
      return (
        <g>
          <Box
            x={x}
            y={y}
            hw={30}
            hh={15}
            height={18}
            top="fill-revio-lilac"
            left="fill-brand-soft"
            right="fill-revio-lilac-line"
          />
          <Box
            x={x + 14}
            y={y - 18 - 4}
            hw={6}
            hh={3}
            height={16}
            top="fill-revio-deep"
            left="fill-primary"
            right="fill-revio-deep"
          />
          <rect x={x - 22} y={y - 14} width={10} height={9} rx={2} className="fill-revio-lime" />
        </g>
      );
    case "library":
      return (
        <g>
          <Box
            x={x}
            y={y}
            hw={28}
            hh={14}
            height={40}
            top="fill-revio-deep"
            left="fill-primary"
            right="fill-revio-deep"
          />
          <rect x={x - 20} y={y - 28} width={7} height={10} rx={2} className="fill-revio-lime" />
          <rect x={x - 20} y={y - 14} width={7} height={8} rx={2} className="fill-revio-lime" />
          <rect x={x + 8} y={y - 22} width={9} height={14} rx={2} className="fill-revio-blush" />
        </g>
      );
    case "fountain":
      return (
        <g>
          <polygon points={diamond(x, y, 34, 17)} className="fill-revio-lilac-line" />
          <polygon points={diamond(x, y - 5, 28, 14)} className="fill-brand-soft" />
          <polygon points={diamond(x, y - 6, 22, 11)} className="fill-sky-300 dark:fill-sky-700" />
          <rect x={x - 3} y={y - 30} width={6} height={24} rx={3} className="fill-revio-deep" />
          <circle cx={x} cy={y - 32} r={5} className="fill-sky-300 dark:fill-sky-600" />
        </g>
      );
  }
}

/**
 * The village in 2D isometric view (D-65): a 3×3 ground, one fixed place per building. An empty place is a dashed
 * outline (« Libre »); a built one is drawn. Pure SVG, no library; the page lists the buildings in text next to it,
 * and the drawing itself has a text alternative.
 */
export function VillageScene({ built }: { built: readonly BuildingId[] }) {
  const owned = new Set<string>(built);
  const byCell = new Map(
    BUILDINGS.map((b) => [`${BUILDING_CELLS[b.id].row},${BUILDING_CELLS[b.id].col}`, b.id]),
  );
  const names = BUILDINGS.filter((b) => owned.has(b.id)).map((b) => b.name);
  const label =
    names.length === 0
      ? "Ton village : un terrain vide, prêt à accueillir ton premier bâtiment."
      : `Ton village : ${names.join(", ")}.`;
  return (
    <svg viewBox="0 12 400 196" role="img" aria-label={label} className="mx-auto h-auto w-full max-w-xl">
      <title>{label}</title>
      {paintOrder().map(({ row, col }) => {
        const { x, y } = cellCenter(row, col);
        const id = byCell.get(`${row},${col}`);
        const isBuilt = id !== undefined && owned.has(id);
        return (
          <g key={`${row}-${col}`}>
            <polygon
              points={diamond(x, y, TILE.halfW - 1, TILE.halfH - 0.5)}
              className={
                isBuilt
                  ? "fill-revio-lilac stroke-revio-lilac-line"
                  : id
                    ? "fill-transparent stroke-primary"
                    : "fill-revio-lilac/50 stroke-revio-lilac-line"
              }
              strokeWidth={id && !isBuilt ? 1.5 : 1}
              strokeDasharray={id && !isBuilt ? "5 4" : undefined}
            />
            {isBuilt && id && <BuildingArt id={id} x={x} y={y} />}
          </g>
        );
      })}
    </svg>
  );
}
