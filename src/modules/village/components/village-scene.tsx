import { BUILDINGS, type BuildingId } from "../domain/catalog";
import { BUILDING_CELLS, cellCenter, DECOR_CELLS, paintOrder, TILE, type DecorKind } from "../domain/layout";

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
 * Colours and animations of the island. The island is an object: its buildings keep their own colours in light and
 * dark mode; the water, the sand and the grass are darker in dark mode. Every animation is permanent and gentle, and
 * stops with `prefers-reduced-motion` and with `html[data-motion="reduce"]` (the island is then still).
 */
const CSS = `
.vs-water-a{stop-color:#8fdcff}.vs-water-b{stop-color:#3fa7e6}
.dark .vs-water-a{stop-color:#1f5a8a}.dark .vs-water-b{stop-color:#0f2c4a}
.vs-sand{fill:#f4e2b2;stroke:#f4e2b2}.dark .vs-sand{fill:#b39d66;stroke:#b39d66}
.vs-cliff{fill:#a9783f;stroke:#a9783f}.dark .vs-cliff{fill:#6a4a2a;stroke:#6a4a2a}
.vs-grass{fill:#86c46a}.dark .vs-grass{fill:#3f7a49}
.vs-grass-edge{fill:#86c46a;stroke:#86c46a}.dark .vs-grass-edge{fill:#3f7a49;stroke:#3f7a49}
.vs-grass2{fill:#93cd76}.dark .vs-grass2{fill:#47854f}
@keyframes vs-wave{from{transform:translateX(0)}to{transform:translateX(-80px)}}
@keyframes vs-foam{0%,100%{opacity:.35}50%{opacity:.85}}
@keyframes vs-ring{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.1)}}
@keyframes vs-bob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-3px) rotate(1.5deg)}}
@keyframes vs-sway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
@keyframes vs-smoke{0%{transform:translateY(0) scale(.7);opacity:.75}100%{transform:translateY(-26px) scale(1.5);opacity:0}}
@keyframes vs-spray{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(-16px);opacity:0}}
.vs-anim{transform-box:fill-box}
.vs-wave1{animation:vs-wave 9s linear infinite}
.vs-wave2{animation:vs-wave 6s linear infinite}
.vs-foam-a{animation:vs-foam 4s ease-in-out infinite}
.vs-ring{transform-origin:center;animation:vs-ring 5s ease-out infinite}
.vs-bob{transform-origin:center;animation:vs-bob 4s ease-in-out infinite}
.vs-sway{transform-origin:50% 100%;animation:vs-sway 5s ease-in-out infinite}
.vs-smoke{transform-origin:center;animation:vs-smoke 3.6s ease-out infinite}
.vs-spray{animation:vs-spray 1.8s ease-out infinite}
@media (prefers-reduced-motion:reduce){.vs-anim{animation:none!important}}
html[data-motion="reduce"] .vs-anim{animation:none!important}
`;

type BoxFill = { top: string; left: string; right: string };

/** A box in isometric view: top, left and right faces. `y` is the centre of its footprint on the ground. */
function Box({
  x,
  y,
  hw,
  hh,
  height,
  fill,
}: {
  x: number;
  y: number;
  hw: number;
  hh: number;
  height: number;
  fill: BoxFill;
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
        fill={fill.left}
      />
      <polygon
        points={poly([
          [x + hw, y],
          [x, y + hh],
          [x, t + hh],
          [x + hw, t],
        ])}
        fill={fill.right}
      />
      <polygon points={diamond(x, t, hw, hh)} fill={fill.top} />
    </g>
  );
}

function Window({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 1.5} y={y - 1.5} width={10} height={11} rx={2} fill="#5b3a1e" />
      <rect x={x} y={y} width={7} height={8} rx={1.5} fill="#fde68a" />
      <line x1={x + 3.5} y1={y} x2={x + 3.5} y2={y + 8} stroke="#5b3a1e" strokeWidth={0.8} />
    </g>
  );
}

function BuildingArt({ id, x, y }: { id: BuildingId; x: number; y: number }) {
  switch (id) {
    case "cabin":
      return (
        <g>
          <ellipse cx={x} cy={y + 10} rx={34} ry={9} fill="#000" opacity={0.14} />
          <Box
            x={x}
            y={y}
            hw={26}
            hh={13}
            height={20}
            fill={{ top: "#e0a468", left: "#b9733d", right: "#d68f52" }}
          />
          <path
            d={`M${x - 26} ${y - 13}l26 13M${x - 26} ${y - 7}l26 13`}
            stroke="#9a5e30"
            strokeWidth={0.8}
            fill="none"
          />
          {/* roof: two slopes with a darker edge */}
          <polygon
            points={poly([
              [x - 31, y - 20],
              [x, y - 20 + 16],
              [x, y - 54],
            ])}
            fill="#e0524d"
          />
          <polygon
            points={poly([
              [x + 31, y - 20],
              [x, y - 20 + 16],
              [x, y - 54],
            ])}
            fill="#b73a36"
          />
          <polyline
            points={poly([
              [x - 31, y - 20],
              [x, y - 54],
              [x + 31, y - 20],
            ])}
            fill="none"
            stroke="#8f2a27"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <Box
            x={x - 12}
            y={y - 38}
            hw={4}
            hh={2}
            height={12}
            fill={{ top: "#d6d3d1", left: "#a8a29e", right: "#c4bfba" }}
          />
          {/* door on the right face, window on the left */}
          <polygon
            points={poly([
              [x + 6, y + 4],
              [x + 15, y - 1],
              [x + 15, y - 13],
              [x + 6, y - 8],
            ])}
            fill="#6b3f1d"
          />
          <circle cx={x + 13} cy={y - 7} r={0.9} fill="#fcd34d" />
          <Window x={x - 17} y={y - 12} />
        </g>
      );
    case "workshop":
      return (
        <g>
          <ellipse cx={x} cy={y + 11} rx={38} ry={10} fill="#000" opacity={0.14} />
          <Box
            x={x}
            y={y}
            hw={30}
            hh={15}
            height={18}
            fill={{ top: "#7a8794", left: "#3a8f87", right: "#4fb3a9" }}
          />
          <polygon points={diamond(x, y - 20, 26, 13)} fill="#a1acb8" />
          {/* garage door */}
          <polygon
            points={poly([
              [x + 5, y + 8],
              [x + 24, y - 2],
              [x + 24, y - 14],
              [x + 5, y - 4],
            ])}
            fill="#f5c542"
          />
          <path
            d={`M${x + 5} ${y}L${x + 24} ${y - 10}M${x + 5} ${y + 4}L${x + 24} ${y - 6}`}
            stroke="#c99a1e"
            strokeWidth={1}
            fill="none"
          />
          {/* chimney and its smoke */}
          <Box
            x={x - 14}
            y={y - 20}
            hw={6}
            hh={3}
            height={20}
            fill={{ top: "#9a3b36", left: "#7c2d2a", right: "#b34a44" }}
          />
          {[0, 1.2, 2.4].map((d, i) => (
            <circle
              key={d}
              className="vs-anim vs-smoke"
              style={{ animationDelay: `${d}s` }}
              cx={x - 14 + i - 1}
              cy={y - 44}
              r={4 - i * 0.5}
              fill="#e5e7eb"
            />
          ))}
          {/* gear on the roof */}
          <g fill="#f97316">
            <circle cx={x + 8} cy={y - 28} r={5.5} />
            {[0, 45, 90, 135].map((a) => (
              <rect
                key={a}
                x={x + 8 - 1.3}
                y={y - 28 - 8}
                width={2.6}
                height={16}
                rx={1}
                transform={`rotate(${a} ${x + 8} ${y - 28})`}
              />
            ))}
          </g>
          <circle cx={x + 8} cy={y - 28} r={2} fill="#7a8794" />
        </g>
      );
    case "library":
      return (
        <g>
          <ellipse cx={x} cy={y + 10} rx={36} ry={9} fill="#000" opacity={0.14} />
          <Box
            x={x}
            y={y}
            hw={28}
            hh={14}
            height={34}
            fill={{ top: "#e8d6b0", left: "#d4bd8c", right: "#f3e6c8" }}
          />
          {/* blue tiled roof */}
          <polygon
            points={poly([
              [x - 32, y - 34],
              [x, y - 34 + 17],
              [x, y - 56],
            ])}
            fill="#4f6fe8"
          />
          <polygon
            points={poly([
              [x + 32, y - 34],
              [x, y - 34 + 17],
              [x, y - 56],
            ])}
            fill="#3550c4"
          />
          <polyline
            points={poly([
              [x - 32, y - 34],
              [x, y - 56],
              [x + 32, y - 34],
            ])}
            fill="none"
            stroke="#25398f"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          {/* columns on the right face */}
          {[8, 14, 20].map((d, i) => (
            <rect
              key={d}
              x={x + d - 1.5}
              y={y - 24 - i * 3}
              width={3}
              height={20 - i * 2 + 4}
              rx={1}
              fill="#fffaf0"
            />
          ))}
          {/* coloured book windows on the left face */}
          <rect x={x - 22} y={y - 28} width={5} height={9} rx={1} fill="#ef4444" />
          <rect x={x - 16.5} y={y - 26} width={4} height={9} rx={1} fill="#22c55e" />
          <rect x={x - 22} y={y - 14} width={5} height={8} rx={1} fill="#facc15" />
          <rect x={x - 16.5} y={y - 12} width={4} height={8} rx={1} fill="#a855f7" />
          {/* little flag */}
          <line x1={x} y1={y - 56} x2={x} y2={y - 66} stroke="#7c5a2a" strokeWidth={1.2} />
          <polygon
            points={poly([
              [x, y - 66],
              [x + 9, y - 63],
              [x, y - 60],
            ])}
            fill="#ec4899"
          />
        </g>
      );
    case "fountain":
      return (
        <g>
          <ellipse cx={x} cy={y + 12} rx={40} ry={11} fill="#000" opacity={0.14} />
          <polygon points={diamond(x, y + 2, 36, 18)} fill="#94a3b8" />
          <polygon points={diamond(x, y - 3, 34, 17)} fill="#e2e8f0" />
          <polygon points={diamond(x, y - 3, 27, 13.5)} fill="#38bdf8" />
          <polygon points={diamond(x, y - 3, 20, 10)} fill="#7dd3fc" />
          <rect x={x - 3.5} y={y - 26} width={7} height={22} rx={3} fill="#cbd5e1" />
          <ellipse cx={x} cy={y - 27} rx={9} ry={4} fill="#e2e8f0" />
          <ellipse cx={x} cy={y - 28} rx={6.5} ry={2.6} fill="#38bdf8" />
          {[-6, 0, 6].map((dx, i) => (
            <circle
              key={dx}
              className="vs-anim vs-spray"
              style={{ animationDelay: `${i * 0.5}s` }}
              cx={x + dx}
              cy={y - 30}
              r={2.2}
              fill="#bae6fd"
            />
          ))}
        </g>
      );
  }
}

function Decor({ kind, x, y }: { kind: DecorKind; x: number; y: number }) {
  switch (kind) {
    case "palm":
    case "palm-small": {
      const k = kind === "palm" ? 1 : 0.78;
      return (
        <g transform={`translate(${x} ${y}) scale(${k})`}>
          <ellipse cx={0} cy={4} rx={13} ry={5} fill="#000" opacity={0.12} />
          <g className="vs-anim vs-sway">
            <path d="M-2 4 Q-6 -16 1 -34 L5 -34 Q1 -14 4 4 Z" fill="#a9733c" />
            <path d="M0 -34 Q-16 -42 -26 -30 Q-12 -36 0 -34Z" fill="#2f9e5b" />
            <path d="M0 -34 Q16 -42 26 -30 Q12 -36 0 -34Z" fill="#2f9e5b" />
            <path d="M2 -34 Q-6 -52 -18 -50 Q-4 -46 2 -34Z" fill="#3fbf72" />
            <path d="M2 -34 Q10 -52 22 -48 Q8 -46 2 -34Z" fill="#3fbf72" />
            <path d="M2 -34 Q-2 -56 2 -58 Q8 -46 2 -34Z" fill="#46c97b" />
            <circle cx={-1} cy={-33} r={2.6} fill="#8b5a2b" />
            <circle cx={5} cy={-32} r={2.6} fill="#8b5a2b" />
          </g>
        </g>
      );
    }
    case "rocks":
      return (
        <g transform={`translate(${x} ${y})`}>
          <ellipse cx={0} cy={5} rx={20} ry={7} fill="#000" opacity={0.12} />
          <polygon points="-16,4 -12,-8 -2,-10 2,4" fill="#9ca3af" />
          <polygon points="-2,-10 2,4 -12,-8" fill="#d1d5db" />
          <polygon points="2,4 5,-4 14,-5 18,4" fill="#6b7280" />
          <polygon points="5,-4 14,-5 10,-9" fill="#9ca3af" />
          <ellipse cx={-6} cy={-12} rx={3} ry={2} fill="#4ade80" />
        </g>
      );
    case "bush":
      return (
        <g transform={`translate(${x} ${y})`}>
          <ellipse cx={0} cy={6} rx={19} ry={6} fill="#000" opacity={0.12} />
          <circle cx={-8} cy={-2} r={9} fill="#2f9e5b" />
          <circle cx={7} cy={-3} r={10} fill="#3fbf72" />
          <circle cx={-1} cy={-9} r={8} fill="#46c97b" />
          <circle cx={-6} cy={-8} r={1.8} fill="#f43f5e" />
          <circle cx={6} cy={-9} r={1.8} fill="#f43f5e" />
          <circle cx={1} cy={-1} r={1.6} fill="#fb7185" />
        </g>
      );
    case "flowers":
      return (
        <g transform={`translate(${x} ${y})`}>
          {FLOWERS.map(([dx, dy, color]) => (
            <g key={`${dx}-${dy}`}>
              <line x1={dx} y1={dy + 1} x2={dx} y2={dy + 6} stroke="#2f9e5b" strokeWidth={1.2} />
              <circle cx={dx} cy={dy} r={3} fill={color} />
              <circle cx={dx} cy={dy} r={1} fill="#f59e0b" />
            </g>
          ))}
        </g>
      );
  }
}

const FLOWERS: readonly [number, number, string][] = [
  [-16, 0, "#f472b6"],
  [-6, 5, "#fde047"],
  [5, -1, "#ffffff"],
  [15, 4, "#c084fc"],
  [-1, -6, "#fb923c"],
];

/** A few waves: one period is 80 px, and the layer slides by exactly one period, so the loop has no seam. */
const WAVE_PATH = `M0 0 ${"q20 -7 40 0 t40 0 ".repeat(9)}`;

/**
 * The village as an island in the middle of the water (D-65): sand, grass, palm trees, a small boat, and the buildings
 * on their fixed places. The water ripples, the foam breathes, the palm trees sway, smoke and spray rise: a gentle
 * permanent animation, still when the person prefers reduced motion. Pure SVG, no library. An empty place is a dashed
 * outline; the drawing has a text alternative and the page lists the buildings in text.
 */
export function VillageScene({ built }: { built: readonly BuildingId[] }) {
  const owned = new Set<string>(built);
  const byCell = new Map(
    BUILDINGS.map((b) => [`${BUILDING_CELLS[b.id].row},${BUILDING_CELLS[b.id].col}`, b.id]),
  );
  const decor = new Map(DECOR_CELLS.map((d) => [`${d.row},${d.col}`, d.kind]));
  const names = BUILDINGS.filter((b) => owned.has(b.id)).map((b) => b.name);
  const label =
    names.length === 0
      ? "Ton village : un terrain vide, prêt à accueillir ton premier bâtiment."
      : `Ton village : ${names.join(", ")}.`;
  const c = cellCenter(1, 1);
  return (
    <svg viewBox="0 0 400 252" role="img" aria-label={label} className="mx-auto h-auto w-full max-w-xl">
      <title>{label}</title>
      <style>{CSS}</style>
      <defs>
        <linearGradient id="vs-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="vs-water-a" />
          <stop offset="1" className="vs-water-b" />
        </linearGradient>
        <clipPath id="vs-frame">
          <rect x="0" y="0" width="400" height="252" rx="28" />
        </clipPath>
      </defs>

      <g clipPath="url(#vs-frame)">
        <rect width="400" height="252" fill="url(#vs-water)" />
        {/* waves, at two speeds */}
        <g opacity={0.45}>
          {[28, 70, 188, 232].map((wy, i) => (
            <path
              key={wy}
              className={`vs-anim ${i % 2 ? "vs-wave2" : "vs-wave1"}`}
              d={WAVE_PATH}
              transform={`translate(${i % 2 ? -30 : 0} ${wy})`}
              stroke="#ffffff"
              strokeWidth={1.6}
              fill="none"
            />
          ))}
        </g>

        {/* foam around the island: a breathing outline and a ring that spreads and fades */}
        <polygon
          className="vs-anim vs-foam-a"
          points={diamond(c.x, c.y + 6, 190, 96)}
          fill="none"
          stroke="#ffffff"
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <polygon
          className="vs-anim vs-ring"
          points={diamond(c.x, c.y + 6, 190, 96)}
          fill="none"
          stroke="#ffffff"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {/* the island: cliff, sand, grass (the stroke rounds the corners) */}
        <polygon
          points={diamond(c.x, c.y + 18, 176, 88)}
          className="vs-cliff"
          strokeWidth={14}
          strokeLinejoin="round"
        />
        <polygon
          points={diamond(c.x, c.y + 6, 176, 88)}
          className="vs-sand"
          strokeWidth={14}
          strokeLinejoin="round"
        />
        <polygon
          points={diamond(c.x, c.y, 160, 80)}
          className="vs-grass-edge"
          strokeWidth={12}
          strokeLinejoin="round"
        />

        {/* the cells, farthest first */}
        {paintOrder().map(({ row, col }) => {
          const { x, y } = cellCenter(row, col);
          const id = byCell.get(`${row},${col}`);
          const isBuilt = id !== undefined && owned.has(id);
          const kind = decor.get(`${row},${col}`);
          return (
            <g key={`${row}-${col}`}>
              <polygon
                points={diamond(x, y, TILE.halfW - 1, TILE.halfH - 0.5)}
                className={(row + col) % 2 ? "vs-grass2" : "vs-grass"}
                stroke={id && !isBuilt ? "#ffffff" : "none"}
                strokeWidth={id && !isBuilt ? 2 : 0}
                strokeDasharray={id && !isBuilt ? "6 4" : undefined}
                strokeLinejoin="round"
              />
              {id && !isBuilt && (
                <polygon
                  points={diamond(x, y, TILE.halfW - 12, TILE.halfH - 6)}
                  fill="#ffffff"
                  opacity={0.22}
                />
              )}
              {isBuilt && id && <BuildingArt id={id} x={x} y={y} />}
              {kind && <Decor kind={kind} x={x} y={y} />}
            </g>
          );
        })}

        {/* a small boat, bobbing on the water */}
        <g transform="translate(46 214)">
          <ellipse cx={0} cy={9} rx={18} ry={2.5} fill="#ffffff" opacity={0.45} />
          <g className="vs-anim vs-bob">
            <polygon points="-15,0 15,0 10,8 -10,8" fill="#c0392b" />
            <polygon points="-15,0 15,0 14,-2 -14,-2" fill="#f1f5f9" />
            <line x1={0} y1={-2} x2={0} y2={-22} stroke="#7c5a2a" strokeWidth={1.5} />
            <polygon points="1,-21 1,-5 14,-5" fill="#ffffff" />
            <polygon points="-1,-19 -1,-5 -9,-5" fill="#fde68a" />
          </g>
        </g>
      </g>
    </svg>
  );
}
