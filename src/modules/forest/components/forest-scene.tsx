import { SPECIES, type SpeciesId } from "../domain/catalog";
import { GRID_SIZE, TILE, paintOrder, plotCenter, plotOf } from "../domain/layout";

const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x},${y}`).join(" ");

const diamond = (x: number, y: number, hw: number, hh: number) =>
  poly([
    [x, y - hh],
    [x + hw, y],
    [x, y + hh],
    [x - hw, y],
  ]);

/**
 * Colours and animation of the forest. The trees keep their own colours in light and dark mode (a little dimmer at night);
 * the sky, the grass and the earth change. The only motion is a slow sway of the trees, stopped by
 * `prefers-reduced-motion` and by `html[data-motion="reduce"]`.
 */
const CSS = `
.fs-sky-a{stop-color:#cdeeff}.fs-sky-b{stop-color:#eaf8e8}
.dark .fs-sky-a{stop-color:#14243a}.dark .fs-sky-b{stop-color:#1c3a33}
.fs-earth{fill:#8a5a34}.dark .fs-earth{fill:#4a3320}
.fs-rim{fill:#b88a56}.dark .fs-rim{fill:#6b4d2e}
.fs-grass{fill:#7cc26a}.dark .fs-grass{fill:#3d7a47}
.fs-grass2{fill:#88cc76}.dark .fs-grass2{fill:#448550}
.fs-tree{transition:filter .3s}.dark .fs-tree{filter:brightness(.8)}
@keyframes fs-sway{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}
.fs-anim{transform-box:fill-box}
.fs-sway{transform-origin:50% 100%;animation:fs-sway 6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.fs-anim{animation:none!important}}
html[data-motion="reduce"] .fs-anim{animation:none!important}
`;

const Shadow = ({ rx = 16, ry = 6 }: { rx?: number; ry?: number }) => (
  <ellipse cx={0} cy={3} rx={rx} ry={ry} fill="#000" opacity={0.15} />
);

/** One tree, drawn with its foot at (0, 0): the trunk and the crown of its species, with their small details. */
function Tree({ species }: { species: SpeciesId }) {
  switch (species) {
    case "fir":
      return (
        <g>
          <Shadow rx={18} />
          <rect x={-3} y={-9} width={6} height={12} rx={1} fill="#7a4b25" />
          {[
            { y: -8, w: 21, h: 28 },
            { y: -24, w: 17, h: 26 },
            { y: -40, w: 12, h: 22 },
          ].map((l, i) => (
            <g key={i}>
              <polygon
                points={poly([
                  [-l.w, l.y],
                  [0, l.y - l.h],
                  [0, l.y],
                ])}
                fill="#1f6f43"
              />
              <polygon
                points={poly([
                  [l.w, l.y],
                  [0, l.y - l.h],
                  [0, l.y],
                ])}
                fill="#2b8c55"
              />
              <path
                d={`M${-l.w + 4} ${l.y - 2}l${l.w - 4} 4M${l.w - 4} ${l.y - 2}l${-(l.w - 4)} 4`}
                stroke="#164f31"
                strokeWidth={0.8}
              />
            </g>
          ))}
          {/* snow on the tips */}
          <polygon points="-4,-56 0,-62 4,-56 0,-54" fill="#f8fafc" />
          <polygon points="-5,-38 0,-48 5,-38 0,-36" fill="#f1f5f9" opacity={0.9} />
          <polygon points="-6,-22 0,-32 6,-22 0,-20" fill="#e2e8f0" opacity={0.85} />
        </g>
      );
    case "birch":
      return (
        <g>
          <Shadow />
          <rect
            x={-3.5}
            y={-32}
            width={7}
            height={36}
            rx={2}
            fill="#fafaf9"
            stroke="#d6d3d1"
            strokeWidth={0.8}
          />
          {[-24, -17, -9, -3].map((y, i) => (
            <rect key={y} x={i % 2 ? -3 : 0} y={y} width={3} height={2} fill="#3f3f46" />
          ))}
          <circle cx={-9} cy={-36} r={11} fill="#5fbf55" />
          <circle cx={9} cy={-38} r={11} fill="#52b34a" />
          <circle cx={0} cy={-49} r={13} fill="#6dcb62" />
          <circle cx={0} cy={-33} r={12} fill="#48a642" />
          <circle cx={-5} cy={-53} r={4} fill="#c5f0b8" opacity={0.8} />
          <circle cx={11} cy={-42} r={3} fill="#c5f0b8" opacity={0.7} />
          <circle cx={-12} cy={-32} r={2.5} fill="#c5f0b8" opacity={0.7} />
        </g>
      );
    case "oak":
      return (
        <g>
          <Shadow rx={20} ry={7} />
          <rect x={-6} y={-24} width={12} height={28} rx={3} fill="#8b5a2b" />
          <path d="M0 -14 l-9 -9 M0 -16 l8 -10" stroke="#8b5a2b" strokeWidth={3} strokeLinecap="round" />
          <path d="M-3 -2v-18M2 0v-14" stroke="#6b4423" strokeWidth={1} />
          <circle cx={-16} cy={-34} r={15} fill="#2f8f4a" />
          <circle cx={16} cy={-34} r={15} fill="#2c8545" />
          <circle cx={0} cy={-48} r={18} fill="#37a055" />
          <circle cx={-9} cy={-27} r={13} fill="#318d4b" />
          <circle cx={10} cy={-27} r={13} fill="#2a7f43" />
          <circle cx={-6} cy={-54} r={10} fill="#4aae5f" opacity={0.9} />
          <circle cx={11} cy={-45} r={7} fill="#5cbd6e" opacity={0.85} />
          <circle cx={-17} cy={-38} r={6} fill="#4aae5f" opacity={0.8} />
          <circle cx={-12} cy={-24} r={2.2} fill="#a16a2c" />
          <circle cx={13} cy={-22} r={2.2} fill="#a16a2c" />
          <circle cx={1} cy={-30} r={2.2} fill="#a16a2c" />
        </g>
      );
    case "maple":
      return (
        <g>
          <Shadow rx={19} ry={7} />
          {/* fallen leaves */}
          <polygon points="-18,7 -14,4 -11,7 -14,10" fill="#e8742a" />
          <polygon points="12,9 16,6 19,9 16,12" fill="#c53a22" />
          <polygon points="3,12 7,9 10,12 7,15" fill="#f0a030" />
          <rect x={-5} y={-24} width={10} height={28} rx={3} fill="#7a4b25" />
          <path d="M0 -14 l-8 -8 M0 -16 l8 -9" stroke="#7a4b25" strokeWidth={3} strokeLinecap="round" />
          <circle cx={-15} cy={-33} r={14} fill="#d9482b" />
          <circle cx={15} cy={-33} r={14} fill="#c53a22" />
          <circle cx={0} cy={-47} r={17} fill="#ef7b2e" />
          <circle cx={-8} cy={-26} r={12} fill="#e0602a" />
          <circle cx={9} cy={-26} r={12} fill="#d4502a" />
          <circle cx={-6} cy={-52} r={8} fill="#f6a23a" opacity={0.9} />
          <circle cx={10} cy={-42} r={6} fill="#f6a23a" opacity={0.85} />
          <polygon points="-14,-34 -10,-38 -6,-34 -10,-30" fill="#f6c14a" opacity={0.8} />
          <polygon points="8,-30 12,-34 16,-30 12,-26" fill="#f6c14a" opacity={0.8} />
        </g>
      );
    case "cherry":
      return (
        <g>
          <Shadow rx={19} ry={7} />
          {/* petals on the ground */}
          <ellipse cx={-14} cy={7} rx={3} ry={1.5} fill="#fbc8d9" />
          <ellipse cx={13} cy={9} rx={3} ry={1.5} fill="#f8b4cb" />
          <ellipse cx={2} cy={12} rx={3} ry={1.5} fill="#fff" opacity={0.9} />
          <path d="M-1 4 Q-6 -10 -2 -26 L4 -26 Q2 -10 3 4 Z" fill="#6b4226" />
          <path d="M0 -18 l-9 -9 M1 -20 l9 -8" stroke="#6b4226" strokeWidth={3} strokeLinecap="round" />
          <circle cx={-15} cy={-34} r={14} fill="#f7a8c4" />
          <circle cx={15} cy={-34} r={14} fill="#f48fb1" />
          <circle cx={0} cy={-47} r={17} fill="#fbc8d9" />
          <circle cx={-8} cy={-27} r={12} fill="#f9b4cc" />
          <circle cx={9} cy={-27} r={12} fill="#f6a0bd" />
          {[
            [-16, -38, "#ec407a"],
            [-6, -52, "#ffffff"],
            [8, -46, "#ec407a"],
            [17, -34, "#ffffff"],
            [-12, -26, "#ffffff"],
            [4, -34, "#ec407a"],
            [-1, -44, "#ffffff"],
            [12, -26, "#ec407a"],
          ].map(([x, y, c]) => (
            <circle key={`${x}-${y}`} cx={x as number} cy={y as number} r={2.2} fill={c as string} />
          ))}
        </g>
      );
    case "parasol":
      return (
        <g>
          <Shadow rx={22} ry={7} />
          <path d="M2 4 Q-8 -14 -3 -46" fill="none" stroke="#8b5a2b" strokeWidth={6} strokeLinecap="round" />
          <path
            d="M-2 -20 q-6 -4 -12 -2"
            fill="none"
            stroke="#8b5a2b"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <ellipse cx={-3} cy={-45} rx={32} ry={10} fill="#1f7a45" />
          <ellipse cx={-3} cy={-50} rx={27} ry={9} fill="#2f9e5b" />
          <ellipse cx={-3} cy={-55} rx={20} ry={7} fill="#3fbf72" />
          <ellipse cx={-8} cy={-57} rx={8} ry={2.5} fill="#7ae0a0" opacity={0.7} />
          <path
            d="M-30 -45 l-4 3 M26 -45 l4 3 M-18 -38 l-2 4 M14 -38 l2 4"
            stroke="#1f7a45"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </g>
      );
    case "sequoia":
      return (
        <g>
          <Shadow rx={22} ry={8} />
          <polygon points="-8,4 -3,-76 3,-76 8,4" fill="#a0522d" />
          <polygon points="0,4 3,-76 8,4" fill="#8a4524" />
          <path d="M-4 -2v-62M-1 0v-70M3 -2v-60" stroke="#7a3d1f" strokeWidth={0.8} />
          {[
            { y: -32, w: 24 },
            { y: -48, w: 20 },
            { y: -62, w: 15 },
            { y: -76, w: 10 },
          ].map((l, i) => (
            <g key={i}>
              <polygon
                points={poly([
                  [-l.w, l.y],
                  [0, l.y - 26],
                  [0, l.y],
                ])}
                fill="#1b5e3a"
              />
              <polygon
                points={poly([
                  [l.w, l.y],
                  [0, l.y - 26],
                  [0, l.y],
                ])}
                fill="#24744a"
              />
            </g>
          ))}
          <polygon points="-3,-96 0,-104 3,-96 0,-94" fill="#2f9e5b" />
        </g>
      );
    case "golden":
      return (
        <g>
          <circle cx={0} cy={-34} r={40} fill="url(#fs-glow)" />
          <Shadow rx={20} ry={7} />
          <rect x={-5} y={-24} width={10} height={28} rx={3} fill="#8b5a2b" />
          <path d="M0 -14 l-8 -8 M0 -16 l8 -9" stroke="#8b5a2b" strokeWidth={3} strokeLinecap="round" />
          <circle cx={-15} cy={-34} r={14} fill="#f5b400" />
          <circle cx={15} cy={-34} r={14} fill="#e8a000" />
          <circle cx={0} cy={-47} r={17} fill="#fcd34d" />
          <circle cx={-8} cy={-27} r={12} fill="#f7bf1a" />
          <circle cx={9} cy={-27} r={12} fill="#eda800" />
          <circle cx={-6} cy={-52} r={8} fill="#fde68a" opacity={0.95} />
          <circle cx={10} cy={-42} r={6} fill="#fde68a" opacity={0.9} />
          {[
            [-22, -52],
            [20, -50],
            [-4, -66],
            [24, -30],
          ].map(([x, y]) => (
            <polygon
              key={`${x}-${y}`}
              points={`${x},${(y as number) - 4} ${(x as number) + 1.2},${(y as number) - 1.2} ${(x as number) + 4},${y} ${(x as number) + 1.2},${(y as number) + 1.2} ${x},${(y as number) + 4} ${(x as number) - 1.2},${(y as number) + 1.2} ${(x as number) - 4},${y} ${(x as number) - 1.2},${(y as number) - 1.2}`}
              fill="#fffbe6"
            />
          ))}
        </g>
      );
  }
}

/** Small things on the grass, one per place, so an empty clearing is not bare: flowers, mushrooms, a stone, tufts. */
function GroundDetail({ index, x, y }: { index: number; x: number; y: number }) {
  switch (index % 5) {
    case 0:
      return (
        <g transform={`translate(${x - 18} ${y + 4})`}>
          <line x1={0} y1={0} x2={0} y2={5} stroke="#3a8a46" strokeWidth={1.2} />
          <circle cx={0} cy={0} r={2.6} fill="#f472b6" />
          <circle cx={0} cy={0} r={0.9} fill="#fde047" />
          <line x1={7} y1={3} x2={7} y2={8} stroke="#3a8a46" strokeWidth={1.2} />
          <circle cx={7} cy={3} r={2.6} fill="#fff" />
          <circle cx={7} cy={3} r={0.9} fill="#f59e0b" />
        </g>
      );
    case 1:
      return (
        <g transform={`translate(${x + 14} ${y + 6})`}>
          <rect x={-1} y={0} width={2.4} height={4} fill="#f5f0e1" />
          <ellipse cx={0} cy={0} rx={4.5} ry={3} fill="#e0392b" />
          <circle cx={-1.5} cy={-0.6} r={0.8} fill="#fff" />
          <circle cx={1.8} cy={0.4} r={0.7} fill="#fff" />
        </g>
      );
    case 2:
      return (
        <g transform={`translate(${x - 12} ${y + 8})`}>
          <ellipse cx={0} cy={0} rx={6} ry={3.2} fill="#9ca3af" />
          <ellipse cx={-1.5} cy={-1} rx={3} ry={1.6} fill="#cbd5e1" />
        </g>
      );
    case 3:
      return (
        <g
          transform={`translate(${x + 10} ${y + 4})`}
          stroke="#3a8a46"
          strokeWidth={1.2}
          strokeLinecap="round"
        >
          <path d="M0 4 l-2 -5 M1 4 l0 -6 M2 4 l2 -5 M-4 5 l-2 -3 M5 5 l3 -3" />
        </g>
      );
    default:
      return (
        <g transform={`translate(${x - 8} ${y + 6})`}>
          <line x1={0} y1={0} x2={0} y2={5} stroke="#3a8a46" strokeWidth={1.2} />
          <circle cx={0} cy={0} r={2.6} fill="#fb923c" />
          <circle cx={0} cy={0} r={0.9} fill="#fff" />
          <line x1={8} y1={2} x2={8} y2={7} stroke="#3a8a46" strokeWidth={1.2} />
          <circle cx={8} cy={2} r={2.6} fill="#c084fc" />
        </g>
      );
  }
}

/**
 * The forest in 2D isometric view (D-69): a clearing of 5 × 5 places under the sky. Each tree planted takes the next place
 * from the middle outwards, drawn as its species; a free place is a small earth mound with a dashed outline. Pure SVG, no
 * library. The drawing has a text alternative (the page lists the trees in text next to it).
 */
export function ForestScene({ trees }: { trees: readonly { species: SpeciesId }[] }) {
  const placed = new Map<string, { species: SpeciesId; index: number }>();
  trees.slice(0, GRID_SIZE * GRID_SIZE).forEach((t, index) => {
    const { row, col } = plotOf(index);
    placed.set(`${row},${col}`, { species: t.species, index });
  });

  const counts = SPECIES.map((s) => ({ s, n: trees.filter((t) => t.species === s.id).length })).filter(
    (c) => c.n > 0,
  );
  const label =
    trees.length === 0
      ? "Ta forêt : une clairière vide, prête pour ton premier arbre."
      : `Ta forêt : ${trees.length} arbre${trees.length > 1 ? "s" : ""} (${counts
          .map((c) => `${c.n} ${c.n > 1 ? c.s.plural : c.s.name.toLowerCase()}`)
          .join(", ")}).`;
  const c = plotCenter(2, 2);
  return (
    <svg viewBox="-20 -42 480 340" role="img" aria-label={label} className="mx-auto h-auto w-full max-w-xl">
      <title>{label}</title>
      <style>{CSS}</style>
      <defs>
        <linearGradient id="fs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="fs-sky-a" />
          <stop offset="1" className="fs-sky-b" />
        </linearGradient>
        <radialGradient id="fs-glow">
          <stop offset="0" stopColor="#fde68a" stopOpacity={0.75} />
          <stop offset="1" stopColor="#fde68a" stopOpacity={0} />
        </radialGradient>
        <clipPath id="fs-frame">
          <rect x="-20" y="-42" width="480" height="340" rx="28" />
        </clipPath>
      </defs>

      <g clipPath="url(#fs-frame)">
        <rect x="-20" y="-42" width="480" height="340" fill="url(#fs-sky)" />

        {/* the clearing: earth under the grass, a lighter rim, then the grass */}
        <polygon
          points={diamond(c.x, c.y + 16, 232, 116)}
          className="fs-earth"
          stroke="#8a5a34"
          strokeWidth={10}
          strokeLinejoin="round"
        />
        <polygon
          points={diamond(c.x, c.y + 6, 232, 116)}
          className="fs-rim"
          stroke="#b88a56"
          strokeWidth={10}
          strokeLinejoin="round"
        />
        <polygon
          points={diamond(c.x, c.y, 222, 111)}
          className="fs-grass"
          stroke="#7cc26a"
          strokeWidth={8}
          strokeLinejoin="round"
        />

        {/* the places, the farthest first */}
        {paintOrder().map(({ row, col }) => {
          const { x, y } = plotCenter(row, col);
          const tree = placed.get(`${row},${col}`);
          return (
            <g key={`${row}-${col}`}>
              <polygon
                points={diamond(x, y, TILE.halfW - 0.5, TILE.halfH - 0.25)}
                className={(row + col) % 2 ? "fs-grass2" : "fs-grass"}
              />
              {tree ? (
                <g className="fs-tree" transform={`translate(${x} ${y + 6})`}>
                  <g className="fs-anim fs-sway" style={{ animationDelay: `${(tree.index * 0.7) % 6}s` }}>
                    <Tree species={tree.species} />
                  </g>
                </g>
              ) : (
                <g>
                  <polygon
                    points={diamond(x, y, TILE.halfW - 10, TILE.halfH - 5)}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={1.4}
                    strokeDasharray="5 4"
                    opacity={0.55}
                  />
                  <ellipse cx={x} cy={y + 2} rx={9} ry={3.6} fill="#a97c50" />
                  <ellipse cx={x - 1} cy={y + 1} rx={5} ry={2} fill="#c19a6b" />
                  <GroundDetail index={row * GRID_SIZE + col} x={x} y={y} />
                </g>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
