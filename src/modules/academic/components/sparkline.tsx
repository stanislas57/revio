/** A smooth line through the last overall averages, ending on a dot, as in the design. Decorative: the figure is written next to it. */
export function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const w = 130;
  const h = 56;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(max - min, 0.5);
  const xy = points.map((p, i): [number, number] => [
    6 + (i / (points.length - 1)) * (w - 12),
    h - 8 - ((p - min) / span) * (h - 18),
  ]);
  // A quadratic curve between the middle of two segments: smooth without overshooting.
  let d = `M ${xy[0]![0]} ${xy[0]![1]}`;
  for (let i = 1; i < xy.length; i++) {
    const [px, py] = xy[i - 1]!;
    const [x, y] = xy[i]!;
    d += ` Q ${px} ${py} ${(px + x) / 2} ${(py + y) / 2}`;
  }
  const [lx, ly] = xy[xy.length - 1]!;
  d += ` T ${lx} ${ly}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden className="h-14 w-[130px] shrink-0">
      <path d={d} fill="none" stroke="var(--revio-social)" strokeWidth="3" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="4.5" fill="#fff" />
    </svg>
  );
}
