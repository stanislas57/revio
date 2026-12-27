/** A small line through some values, ending on a dot. Decorative: the figures are always written next to it. */
export function MiniCurve({
  values,
  color,
  width = 110,
  height = 30,
}: {
  values: readonly number[];
  color: string;
  width?: number;
  height?: number;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const span = Math.max(Math.max(...values) - min, 0.5);
  const xy = values.map((v, i): [number, number] => [
    4 + (i / (values.length - 1)) * (width - 8),
    height - 4 - ((v - min) / span) * (height - 8),
  ]);
  const [lx, ly] = xy[xy.length - 1]!;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden className="shrink-0">
      <polyline
        points={xy.map(([x, y]) => `${x},${y}`).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lx} cy={ly} r="3.5" fill={color} />
    </svg>
  );
}
