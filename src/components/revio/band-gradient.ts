/** The home squares' band (D-75): violet at the first square, blue at the last, each square one slice of it. */
export const BAND_FROM = "#7b2ff7";
export const BAND_TO = "#2563eb";

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)) as [number, number, number];
}

/** The colour at `t` (0 → `from`, 1 → `to`) on a straight line between two `#rrggbb` colours. */
export function mixHex(from: string, to: string, t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  const a = channels(from);
  const b = channels(to);
  return `#${a
    .map((v, k) =>
      Math.round(v + (b[k]! - v) * clamped)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * The background of square `index` out of `count`: its own slice of the violet-to-blue band, left to right, so the
 * squares side by side read as one ribbon.
 */
export function bandGradient(index: number, count: number): string {
  const n = Math.max(1, count);
  const i = ((index % n) + n) % n;
  return `linear-gradient(90deg, ${mixHex(BAND_FROM, BAND_TO, i / n)} 0%, ${mixHex(BAND_FROM, BAND_TO, (i + 1) / n)} 100%)`;
}
