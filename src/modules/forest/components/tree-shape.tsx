import { seeded } from "../domain/scene";
import type { Species, TreeSize } from "../domain/forest";

/** The colours of a tree are its own, the same in light and dark mode (it is an object, like a picture). */
type Tones = { dark: string; mid: string; light: string };

const GREENS: readonly Tones[] = [
  { dark: "#2f7d45", mid: "#4b9e52", light: "#7cc466" },
  { dark: "#3c7a2e", mid: "#649f35", light: "#9cc94f" },
  { dark: "#1f7260", mid: "#34967a", light: "#63bf98" },
];

const RARE: Record<Exclude<Species, "oak">, Tones> = {
  cherry: { dark: "#d0578a", mid: "#ec84ad", light: "#ffc2d8" },
  maple: { dark: "#a8321f", mid: "#d95030", light: "#f79a45" },
  sequoia: { dark: "#14503f", mid: "#1f6e55", light: "#3a9a74" },
};

export type Shape = "round" | "tall" | "pine";

/** The look of one tree, drawn from the id of its session: the tree seen growing is the one found in the forest. */
export function treeLook(key: string, species: Species): { shape: Shape; tones: Tones } {
  if (species === "sequoia") return { shape: "pine", tones: RARE.sequoia };
  if (species !== "oak") return { shape: "round", tones: RARE[species] };
  const shapes: Shape[] = ["round", "tall", "pine"];
  return {
    shape: shapes[Math.floor(seeded(key, 4) * shapes.length)]!,
    tones: GREENS[Math.floor(seeded(key, 5) * GREENS.length)]!,
  };
}

function Round({ t }: { t: Tones }) {
  return (
    <>
      <path d="M-4 0-2.5-26h5L4 0Z" fill="#7d5233" />
      <path d="M-1-18-11-30M1-22 10-32" stroke="#7d5233" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="-13" cy="-32" r="13" fill={t.dark} />
      <circle cx="13" cy="-33" r="13" fill={t.dark} />
      <circle cx="0" cy="-46" r="17" fill={t.mid} />
      <circle cx="-6" cy="-31" r="12" fill={t.mid} />
      <circle cx="9" cy="-39" r="11" fill={t.mid} />
      <circle cx="-6" cy="-50" r="8" fill={t.light} />
      <circle cx="6" cy="-43" r="5" fill={t.light} />
      <circle cx="-14" cy="-35" r="4" fill={t.light} />
    </>
  );
}

function Tall({ t }: { t: Tones }) {
  return (
    <>
      <path d="M-3.5 0-2-30h4L3.5 0Z" fill="#8a5a36" />
      <ellipse cx="0" cy="-42" rx="17" ry="27" fill={t.dark} />
      <ellipse cx="-3" cy="-45" rx="13" ry="22" fill={t.mid} />
      <ellipse cx="-7" cy="-53" rx="6" ry="11" fill={t.light} />
      <circle cx="7" cy="-34" r="4" fill={t.light} opacity="0.7" />
    </>
  );
}

function Pine({ t }: { t: Tones }) {
  return (
    <>
      <path d="M-3.5 0V-16h7V0Z" fill="#6f482c" />
      <path d="M0-48 22-12Q0-4-22-12Z" fill={t.dark} />
      <path d="M0-60 18-28Q0-21-18-28Z" fill={t.mid} />
      <path d="M0-72 13-45Q0-39-13-45Z" fill={t.light} />
      <path d="M0-72 0-41Q-7-41-13-45Z" fill={t.mid} opacity="0.55" />
    </>
  );
}

const GROWN: Record<Exclude<TreeSize, "sprout">, number> = { tree: 0.76, big: 1.06 };

/**
 * A tree standing on the point (0, 0), growing upwards: at most 76 units high and 52 wide. `size` null is the seed of a
 * session not long enough yet. A sprout is a young plant of its own, not a small copy of the tree.
 */
export function TreeShape({
  size,
  species = "oak",
  seed = "",
}: {
  size: TreeSize | null;
  species?: Species;
  seed?: string;
}) {
  const { shape, tones } = treeLook(seed, species);
  return (
    <>
      <ellipse
        cx="0"
        cy="1"
        rx={size === "big" ? 21 : size === "tree" ? 16 : 11}
        ry="4"
        fill="#10231a"
        opacity="0.22"
      />
      {size === null && (
        <>
          <ellipse cx="0" cy="-3" rx="7" ry="5" fill="#b9854f" />
          <path d="M0-7C0-14 4-17 10-17 10-11 6-7 0-7Z" fill={tones.light} />
        </>
      )}
      {size === "sprout" && (
        <>
          <path d="M0 0Q-1-12 1-24" stroke={tones.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M0-12C-10-11-15-17-15-23-6-24 0-20 0-12Z" fill={tones.mid} />
          <path d="M1-22C2-32 8-36 17-35 16-27 10-22 1-22Z" fill={tones.light} />
        </>
      )}
      {(size === "tree" || size === "big") && (
        <g transform={`scale(${GROWN[size]})`}>
          {shape === "round" && <Round t={tones} />}
          {shape === "tall" && <Tall t={tones} />}
          {shape === "pine" && <Pine t={tones} />}
          {species === "cherry" &&
            [
              [-14, -36],
              [-3, -55],
              [8, -47],
              [14, -30],
              [-4, -37],
            ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" fill="#fff4f8" />)}
        </g>
      )}
    </>
  );
}
