import type { Species, TreeSize } from "../domain/forest";
import { ordinaryKind, type OrdinaryKind } from "../domain/looks";
import { seeded } from "../domain/scene";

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

/** Kinds recognised by their own colours; the others take one of the greens. */
const OWN_TONES: Partial<Record<OrdinaryKind, Tones>> = {
  fir: { dark: "#1f6f43", mid: "#2b8c55", light: "#3fa96a" },
  birch: { dark: "#48a642", mid: "#5fbf55", light: "#a5e196" },
  parasol: { dark: "#1f7a45", mid: "#2f9e5b", light: "#4cc77c" },
};

export type Shape = OrdinaryKind | "sequoia";

/** The look of one tree, drawn from the id of its session: the tree seen growing is the one found in the forest. */
export function treeLook(key: string, species: Species): { shape: Shape; tones: Tones } {
  if (species === "sequoia") return { shape: "sequoia", tones: RARE.sequoia };
  if (species !== "oak") return { shape: "oak", tones: RARE[species] };
  const shape = ordinaryKind(key);
  return { shape, tones: OWN_TONES[shape] ?? GREENS[Math.floor(seeded(key, 5) * GREENS.length)]! };
}

function Round({ t, acorns }: { t: Tones; acorns: boolean }) {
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
      {acorns &&
        [
          [-12, -26],
          [14, -28],
          [1, -33],
        ].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.2" fill="#b5782f" />)}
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

function Pine({ t, snow = false }: { t: Tones; snow?: boolean }) {
  return (
    <>
      <path d="M-3.5 0V-16h7V0Z" fill="#6f482c" />
      <path d="M0-48 22-12Q0-4-22-12Z" fill={t.dark} />
      <path d="M0-60 18-28Q0-21-18-28Z" fill={t.mid} />
      <path d="M0-72 13-45Q0-39-13-45Z" fill={t.light} />
      <path d="M0-72 0-41Q-7-41-13-45Z" fill={t.mid} opacity="0.55" />
      {snow && (
        <>
          <path
            d="M-21-12.5Q0-4.5 21-12.5M-17-28.5Q0-21.5 17-28.5M-12-45.5Q0-40 12-45.5"
            stroke="#f1f5f9"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M0-72 5-61.5Q2-64 0-62-2-64-5-61.5Z" fill="#fff" />
        </>
      )}
    </>
  );
}

function Birch({ t }: { t: Tones }) {
  return (
    <>
      <rect x="-3.5" y="-34" width="7" height="34" rx="2" fill="#fafaf9" stroke="#cfcac4" strokeWidth="0.8" />
      {[-26, -19, -11, -5].map((y, i) => (
        <rect key={y} x={i % 2 ? -3 : 0} y={y} width="3" height="2" fill="#3f3f46" />
      ))}
      <circle cx="-9" cy="-38" r="11" fill={t.mid} />
      <circle cx="9" cy="-40" r="11" fill={t.dark} />
      <circle cx="0" cy="-52" r="13" fill={t.mid} />
      <circle cx="0" cy="-36" r="11" fill={t.dark} />
      <circle cx="-5" cy="-56" r="4" fill={t.light} />
      <circle cx="11" cy="-44" r="3" fill={t.light} />
      <circle cx="-12" cy="-35" r="2.5" fill={t.light} />
    </>
  );
}

function Parasol({ t }: { t: Tones }) {
  return (
    <>
      <path d="M2 0Q-8-18-1-48" fill="none" stroke="#8b5a2b" strokeWidth="6" strokeLinecap="round" />
      <path d="M-3-24Q-8-29-14-28" fill="none" stroke="#8b5a2b" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="0" cy="-48" rx="26" ry="10" fill={t.dark} />
      <ellipse cx="0" cy="-54" rx="22" ry="9" fill={t.mid} />
      <ellipse cx="0" cy="-60" rx="16" ry="7" fill={t.light} />
      <ellipse cx="-5" cy="-62" rx="6" ry="2.2" fill="#9be8b8" opacity="0.8" />
    </>
  );
}

/** Petals under a cherry tree, fallen leaves under a maple. */
function Fallen({ species }: { species: Species }) {
  if (species === "cherry")
    return (
      <>
        <ellipse cx="-15" cy="2" rx="3" ry="1.5" fill="#fbc8d9" />
        <ellipse cx="12" cy="4" rx="3" ry="1.5" fill="#f48fb1" />
        <ellipse cx="-3" cy="5" rx="3" ry="1.5" fill="#fff4f8" />
      </>
    );
  if (species === "maple")
    return (
      <>
        <path d="M-19 2-15-1-12 2-15 5Z" fill="#e8742a" />
        <path d="M11 4 15 1 18 4 15 7Z" fill="#c53a22" />
        <path d="M-3 5 1 2 4 5 1 7Z" fill="#f0a030" />
      </>
    );
  return null;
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
      {(size === "tree" || size === "big") && <Fallen species={species} />}
      {(size === "tree" || size === "big") && (
        <g transform={`scale(${GROWN[size]})`}>
          {shape === "oak" && <Round t={tones} acorns={species === "oak"} />}
          {shape === "poplar" && <Tall t={tones} />}
          {shape === "fir" && <Pine t={tones} snow />}
          {shape === "sequoia" && <Pine t={tones} />}
          {shape === "birch" && <Birch t={tones} />}
          {shape === "parasol" && <Parasol t={tones} />}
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
